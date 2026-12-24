"use server";

import { UserError } from "@/lib/userError";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { friendlyError } from "@/lib/errors";

const USER_BUCKETS = ["documenten", "bouwfotos", "inspiratie", "overzicht"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type NewCredentials = { email: string; password: string };

// Zonder tekens die op elkaar lijken (0/O, 1/l/I), zodat het overtypen vanaf een telefoon lukt.
const PASSWORD_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generatePassword() {
  return Array.from({ length: 12 }, () => PASSWORD_CHARS[randomInt(PASSWORD_CHARS.length)]).join("");
}

/**
 * Maakt een bevestigd account aan met een tijdelijk wachtwoord. De database weigert nieuwe
 * accounts tenzij het adres even op de uitnodigingenlijst staat; die rij zetten we hier alleen
 * voor de duur van het aanmaken neer.
 */
export async function createAccount(formData: FormData): Promise<NewCredentials> {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new UserError("Vul een geldig e-mailadres in.");

  const supabase = await createClient();
  const { error: allowError } = await supabase.from("invited_emails").upsert({ email });
  if (allowError) throw new UserError(friendlyError(allowError));

  const password = generatePassword();
  const admin = createServiceClient();
  const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });

  await supabase.from("invited_emails").delete().eq("email", email);

  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      throw new UserError("Er bestaat al een account met dit e-mailadres.");
    }
    throw new UserError("Account aanmaken mislukt. Probeer het nog eens.");
  }

  const partnerOf = String(formData.get("partner_of") ?? "");
  if (partnerOf && created.user) {
    const { error: linkError } = await admin
      .from("household_members")
      .insert({ member_id: created.user.id, owner_id: partnerOf });
    if (linkError) {
      // Liever geen half resultaat: het net aangemaakte account weer weghalen.
      await admin.auth.admin.deleteUser(created.user.id);
      throw new UserError(linkErrorMessage(linkError));
    }
  }

  revalidatePath("/dashboard/beheer/accounts");
  return { email, password };
}

/** Geeft een bestaand account een nieuw tijdelijk wachtwoord, bv. als iemand het kwijt is. */
export async function resetAccountPassword(userId: string): Promise<NewCredentials> {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");

  const admin = createServiceClient();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError || !found.user?.email) throw new UserError("Account niet gevonden.");

  const password = generatePassword();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) throw new UserError("Nieuw wachtwoord instellen mislukt.");

  return { email: found.user.email, password };
}

function linkErrorMessage(error: { code?: string; message: string }) {
  // P0001 = onze eigen melding uit de database ("Dit account heeft zelf al een partner.").
  if (error.code === "P0001") return error.message;
  if (error.code === "23505") return "Dit huishouden heeft al een partner (maximaal 2 personen).";
  return "Koppelen mislukt. Probeer het nog eens.";
}

/** Zorgt dat een beheeractie nooit het eigen (beheerders)account raakt. */
async function assertOtherAccount(userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");
  if (user.id === userId) throw new UserError("Dit kan niet bij je eigen account.");

  const { data: settings } = await createServiceClient()
    .from("house_settings")
    .select("is_admin")
    .eq("user_id", userId)
    .maybeSingle();
  if (settings?.is_admin) throw new UserError("Dit kan niet bij een beheerdersaccount.");
}

/** Wijzigt het e-mailadres van een account, direct bevestigd (er wordt geen mail verstuurd). */
export async function updateAccountEmail(userId: string, formData: FormData) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  await assertOtherAccount(userId);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new UserError("Vul een geldig e-mailadres in.");

  const { error } = await createServiceClient().auth.admin.updateUserById(userId, { email, email_confirm: true });
  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      throw new UserError("Er bestaat al een account met dit e-mailadres.");
    }
    throw new UserError("E-mailadres wijzigen mislukt.");
  }

  revalidatePath("/dashboard/beheer/accounts");
}

/** Haalt de tweestapsverificatie van een ander account weg, bijvoorbeeld als iemand de telefoon kwijt is. Daarna kan die persoon met het wachtwoord inloggen en het opnieuw instellen. */
export async function resetAccountMfa(userId: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  await assertOtherAccount(userId);

  const admin = createServiceClient();
  const { data, error } = await admin.auth.admin.mfa.listFactors({ userId });
  if (error) throw new UserError("Ophalen mislukt.");
  const factors = data?.factors ?? [];
  if (factors.length === 0) throw new UserError("Dit account gebruikt geen tweestapsverificatie.");

  for (const factor of factors) {
    const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId });
    if (deleteError) throw new UserError("Resetten mislukt. Probeer het nog eens.");
  }

  revalidatePath("/dashboard/beheer/accounts");
}

/** Blokkeert of deblokkeert een account zonder iets te verwijderen: inloggen lukt dan niet meer. */
export async function setAccountBlocked(userId: string, blocked: boolean) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  await assertOtherAccount(userId);

  const { error } = await createServiceClient().auth.admin.updateUserById(userId, {
    ban_duration: blocked ? "876000h" : "none",
  });
  if (error) throw new UserError("Wijzigen mislukt.");

  revalidatePath("/dashboard/beheer/accounts");
}

async function listAllFiles(
  storage: ReturnType<typeof createServiceClient>["storage"],
  bucket: string,
  prefix: string,
): Promise<string[]> {
  const { data } = await storage.from(bucket).list(prefix, { limit: 1000 });
  const paths: string[] = [];
  for (const item of data ?? []) {
    const fullPath = `${prefix}/${item.name}`;
    // Mappen hebben geen id; die lopen we in.
    if (item.id) paths.push(fullPath);
    else paths.push(...(await listAllFiles(storage, bucket, fullPath)));
  }
  return paths;
}

/**
 * Verwijdert een account definitief, inclusief alle bestanden. De rijen in alle tabellen
 * verdwijnen vanzelf mee (on delete cascade). Het e-mailadres moet ter bevestiging ingetypt zijn.
 */
export async function deleteAccount(userId: string, confirmEmail: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  await assertOtherAccount(userId);

  const admin = createServiceClient();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError || !found.user) throw new UserError("Account niet gevonden.");

  // Verwijder je de eigenaar, dan verdwijnen de gedeelde gegevens ook voor de partner.
  const { data: partner } = await admin.from("household_members").select("member_id").eq("owner_id", userId).maybeSingle();
  if (partner) throw new UserError("Dit account heeft een partner. Ontkoppel die eerst.");

  if ((found.user.email ?? "").toLowerCase() !== confirmEmail.trim().toLowerCase()) {
    throw new UserError("Het ingetypte e-mailadres klopt niet.");
  }

  // Kinderaccounts van dit huishouden gaan mee: zonder ouder kan niemand ze beheren.
  const { data: kids } = await admin.from("kid_profiles").select("kid_id").eq("owner_id", userId);
  for (const kid of kids ?? []) {
    await admin.auth.admin.deleteUser(kid.kid_id as string);
  }
  const { data: viewers } = await admin.from("noodmap_viewers").select("viewer_id").eq("owner_id", userId);
  for (const viewer of viewers ?? []) {
    await admin.auth.admin.deleteUser(viewer.viewer_id as string);
  }

  for (const bucket of USER_BUCKETS) {
    const files = await listAllFiles(admin.storage, bucket, userId);
    for (let i = 0; i < files.length; i += 100) {
      await admin.storage.from(bucket).remove(files.slice(i, i + 100));
    }
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new UserError("Account verwijderen mislukt. Probeer het nog eens.");

  revalidatePath("/dashboard/beheer/accounts");
}

/**
 * Koppelt een account als partner aan een huishouden (de eigenaar). Vanaf dan ziet en bewerkt het
 * dezelfde gegevens als de eigenaar; de eigen gegevens van het partneraccount zijn verborgen zolang
 * de koppeling bestaat en komen terug als je ontkoppelt.
 */
export async function linkPartner(memberId: string, ownerId: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  if (memberId === ownerId) throw new UserError("Kies twee verschillende accounts.");
  await assertOtherAccount(memberId);

  const { error } = await createServiceClient().from("household_members").insert({ member_id: memberId, owner_id: ownerId });
  if (error) throw new UserError(linkErrorMessage(error));

  revalidatePath("/dashboard/beheer/accounts");
}

/** Haalt de koppeling weg. De gedeelde gegevens blijven bij de eigenaar. */
export async function unlinkPartner(memberId: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");

  const { error } = await createServiceClient().from("household_members").delete().eq("member_id", memberId);
  if (error) throw new UserError("Ontkoppelen mislukt.");

  revalidatePath("/dashboard/beheer/accounts");
}
