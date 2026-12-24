"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { requireParent } from "@/lib/kidSession";
import { createInvitedUser, generateLoginPassword, usernameTaken, viewerEmailCandidates } from "@/lib/loginAccounts";
import { normalizeUsername } from "@/lib/kids";
import { CHAPTER_IDS, getBlock, hasContent, sanitizeFields, secretKeys } from "@/lib/noodmap";
import { encryptFields, noodmapKey } from "@/lib/noodmapCrypto";

const MAX_ITEMS_PER_BLOCK = 100;
const MAX_VIEWERS = 8;

function revalidateNoodmap(chapterId?: string) {
  revalidatePath("/dashboard/noodmap");
  if (chapterId) revalidatePath(`/dashboard/noodmap/${chapterId}`);
}

/**
 * Slaat een regel of formulier van de Noodmap op. Het formulier wordt gecontroleerd tegen de definitie en de
 * gevoelige velden worden versleuteld voordat ze in de database komen.
 */
export async function saveNoodmapItem(blockId: string, itemId: string | null, formData: FormData) {
  await requireParent();
  const found = getBlock(blockId);
  if (!found) throw new UserError("Onbekend onderdeel.");
  const { chapter, block } = found;

  const input: Record<string, string> = {};
  for (const [name, value] of formData.entries()) {
    if (typeof value === "string") input[name] = value;
  }
  const clean = sanitizeFields(block, input);
  if (!hasContent(clean)) throw new UserError("Vul minstens één veld in.");

  const secrets = secretKeys(block).filter((k) => clean[k]);
  let stored = clean;
  if (secrets.length > 0) {
    const key = noodmapKey();
    if (!key) throw new UserError("De versleuteling is nog niet ingesteld, dus gevoelige gegevens kunnen nu nog niet worden opgeslagen.");
    stored = encryptFields(clean, secrets, key);
  }

  const supabase = await createClient();
  const now = new Date().toISOString();

  if (block.kind === "single") {
    const { data: existing } = await supabase.from("noodmap_items").select("id").eq("block", block.id).limit(1).maybeSingle();
    const { error } = existing
      ? await supabase.from("noodmap_items").update({ fields: stored, updated_at: now }).eq("id", existing.id)
      : await supabase.from("noodmap_items").insert({ chapter: chapter.id, block: block.id, fields: stored });
    if (error) throw new UserError(friendlyError(error));
  } else if (itemId) {
    const { error } = await supabase.from("noodmap_items").update({ fields: stored, updated_at: now }).eq("id", itemId).eq("block", block.id);
    if (error) throw new UserError(friendlyError(error));
  } else {
    const { count } = await supabase.from("noodmap_items").select("id", { count: "exact", head: true }).eq("block", block.id);
    if ((count ?? 0) >= MAX_ITEMS_PER_BLOCK) throw new UserError("Je kunt hier niet meer regels toevoegen.");
    const { error } = await supabase
      .from("noodmap_items")
      .insert({ chapter: chapter.id, block: block.id, position: count ?? 0, fields: stored });
    if (error) throw new UserError(friendlyError(error));
  }

  revalidateNoodmap(chapter.id);
}

export async function deleteNoodmapItem(chapterId: string, itemId: string) {
  await requireParent();
  const supabase = await createClient();
  const { error } = await supabase.from("noodmap_items").delete().eq("id", itemId);
  if (error) throw new UserError(friendlyError(error));
  revalidateNoodmap(chapterId);
}

// ---------------------------------------------------------------- vertrouwde personen (alleen lezen)

export type ViewerCredentials = { name: string; username: string; password: string };

function parseChapters(formData: FormData): string[] {
  const chapters = formData.getAll("chapters").map(String).filter((c) => CHAPTER_IDS.includes(c));
  if (chapters.length === 0) throw new UserError("Kies minstens één onderdeel dat deze persoon mag lezen.");
  return [...new Set(chapters)];
}

function parseViewerName(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new UserError("Vul de naam in.");
  if (name.length > 40) throw new UserError("De naam is te lang (maximaal 40 tekens).");
  const relation = String(formData.get("relation") ?? "").trim().slice(0, 40) || null;
  return { name, relation };
}

async function ownViewer(viewerId: string) {
  await requireParent();
  const supabase = await createClient();
  const { data } = await supabase.from("noodmap_viewers").select("viewer_id, name, username").eq("viewer_id", viewerId).maybeSingle();
  if (!data) throw new UserError("Persoon niet gevonden.");
  return { supabase, viewer: data as { viewer_id: string; name: string; username: string } };
}

/** Maakt een eigen inlog aan voor een vertrouwd persoon: alleen lezen, en alleen de gekozen onderdelen. */
export async function createViewer(formData: FormData): Promise<ViewerCredentials> {
  await requireParent();
  const { name, relation } = parseViewerName(formData);
  const chapters = parseChapters(formData);

  const checked = normalizeUsername(String(formData.get("username") ?? ""));
  if (!checked.ok) throw new UserError(checked.reason);
  const username = checked.username;

  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { count } = await supabase.from("noodmap_viewers").select("viewer_id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_VIEWERS) throw new UserError(`Je kunt maximaal ${MAX_VIEWERS} personen toegang geven.`);

  const admin = createServiceClient();
  if (await usernameTaken(admin, username)) throw new UserError("Deze gebruikersnaam is al in gebruik. Kies een andere.");

  const password = generateLoginPassword();
  const created = await createInvitedUser(admin, viewerEmailCandidates(username), password);

  const { error } = await admin
    .from("noodmap_viewers")
    .insert({ viewer_id: created.id, owner_id: ownerId, name, relation, username, auth_email: created.email, chapters });
  if (error) {
    // Liever geen half resultaat: het net aangemaakte account weer weghalen.
    await admin.auth.admin.deleteUser(created.id);
    throw new UserError(error.code === "23505" ? "Deze gebruikersnaam is al in gebruik. Kies een andere." : friendlyError(error));
  }

  revalidateNoodmap();
  return { name, username, password };
}

/** Wijzigt naam, relatie en de onderdelen die iemand mag lezen. */
export async function updateViewer(viewerId: string, formData: FormData) {
  const { supabase } = await ownViewer(viewerId);
  const { name, relation } = parseViewerName(formData);
  const chapters = parseChapters(formData);
  const { error } = await supabase.from("noodmap_viewers").update({ name, relation, chapters }).eq("viewer_id", viewerId);
  if (error) throw new UserError(friendlyError(error));
  revalidateNoodmap();
}

/** Maakt een nieuw wachtwoord (bijvoorbeeld als het kwijt is). */
export async function resetViewerPassword(viewerId: string): Promise<ViewerCredentials> {
  const { viewer } = await ownViewer(viewerId);
  const password = generateLoginPassword();
  const { error } = await createServiceClient().auth.admin.updateUserById(viewerId, { password });
  if (error) throw new UserError("Nieuw wachtwoord instellen mislukt.");
  return { name: viewer.name, username: viewer.username, password };
}

/** Haalt de toegang weg: het account wordt verwijderd. */
export async function deleteViewer(viewerId: string) {
  await ownViewer(viewerId);
  const { error } = await createServiceClient().auth.admin.deleteUser(viewerId);
  if (error) throw new UserError("Verwijderen mislukt. Probeer het nog eens.");
  revalidateNoodmap();
}
