"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { requireParent } from "@/lib/kidSession";
import { KID_COLORS, KID_EMOJIS, kidEmailCandidates, normalizeUsername, roundMoney } from "@/lib/kids";
import { todayISO } from "@/lib/format";

const MAX_KIDS = 6;

export type KidCredentials = { name: string; username: string; password: string };

const WORDS = [
  "zon", "maan", "ster", "wolk", "regen", "bloem", "appel", "peer", "kikker", "vlinder", "beer", "vis",
  "boot", "trein", "taart", "koek", "draak", "uil", "paard", "konijn", "tulp", "berg", "strand", "gras",
];

/** Twee woorden en een getal: makkelijk te onthouden en over te typen voor een kind. */
function generateKidPassword() {
  const pick = () => WORDS[randomInt(WORDS.length)];
  return `${pick()}-${pick()}-${randomInt(100, 1000)}`;
}

function revalidateKids() {
  revalidatePath("/dashboard/kinderen");
}

/** Controleert dat dit kind bij het huishouden van de ingelogde ouder hoort (RLS laat anders niets zien). */
async function ownKid(kidId: string) {
  await requireParent();
  const supabase = await createClient();
  const { data } = await supabase.from("kid_profiles").select("kid_id, name, username").eq("kid_id", kidId).maybeSingle();
  if (!data) throw new Error("Kind niet gevonden.");
  return { supabase, kid: data as { kid_id: string; name: string; username: string } };
}

function parseLook(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Vul de naam van je kind in.");
  if (name.length > 30) throw new Error("De naam is te lang (maximaal 30 tekens).");

  const emoji = String(formData.get("emoji") ?? "");
  if (!KID_EMOJIS.includes(emoji)) throw new Error("Kies een plaatje.");

  const color = String(formData.get("color") ?? "");
  if (!(KID_COLORS as readonly string[]).includes(color)) throw new Error("Kies een kleur.");

  const allowanceRaw = String(formData.get("allowance_amount") ?? "").replace(",", ".").trim();
  const allowance = allowanceRaw === "" ? null : Number(allowanceRaw);
  if (allowance !== null && (!Number.isFinite(allowance) || allowance < 0 || allowance >= 1000)) {
    throw new Error("Vul een geldig bedrag in voor het zakgeld.");
  }
  const period = String(formData.get("allowance_period") ?? "week");
  if (period !== "week" && period !== "maand") throw new Error("Kies week of maand.");

  return {
    name,
    emoji,
    color,
    allowance_amount: allowance === null ? null : roundMoney(allowance),
    allowance_period: period,
  };
}

/**
 * Maakt een kindaccount aan: een eigen inlog met gebruikersnaam en een wachtwoord dat de ouder eenmalig
 * te zien krijgt. De database weigert nieuwe accounts zonder uitnodiging; het (nooit gebruikte) adres
 * zetten we daarom alleen voor de duur van het aanmaken op de uitnodigingenlijst.
 */
export async function createKid(formData: FormData): Promise<KidCredentials> {
  await requireParent();
  const look = parseLook(formData);

  const checked = normalizeUsername(String(formData.get("username") ?? ""));
  if (!checked.ok) throw new Error(checked.reason);
  const username = checked.username;

  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);

  const { count } = await supabase.from("kid_profiles").select("kid_id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_KIDS) throw new Error(`Je kunt maximaal ${MAX_KIDS} kinderen toevoegen.`);

  const admin = createServiceClient();
  const { data: taken } = await admin.from("kid_profiles").select("kid_id").ilike("username", username).maybeSingle();
  if (taken) throw new Error("Deze gebruikersnaam is al in gebruik. Kies een andere.");

  const password = generateKidPassword();
  let created: { id: string; email: string } | null = null;

  for (const email of kidEmailCandidates(username)) {
    await admin.from("invited_emails").upsert({ email });
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    await admin.from("invited_emails").delete().eq("email", email);
    if (data?.user) {
      created = { id: data.user.id, email };
      break;
    }
    if (error?.message.toLowerCase().includes("already")) {
      throw new Error("Deze gebruikersnaam is al in gebruik. Kies een andere.");
    }
  }
  if (!created) throw new Error("Het account aanmaken is mislukt. Probeer het nog eens.");

  const { error: profileError } = await admin.from("kid_profiles").insert({
    kid_id: created.id,
    owner_id: ownerId,
    username,
    auth_email: created.email,
    ...look,
  });
  if (profileError) {
    // Liever geen half resultaat: het net aangemaakte account weer weghalen.
    await admin.auth.admin.deleteUser(created.id);
    throw new Error(profileError.code === "23505" ? "Deze gebruikersnaam is al in gebruik. Kies een andere." : friendlyError(profileError));
  }

  revalidateKids();
  return { name: look.name, username, password };
}

/** Geeft het kind een nieuw wachtwoord (bijvoorbeeld als het kwijt is). */
export async function resetKidPassword(kidId: string): Promise<KidCredentials> {
  const { kid } = await ownKid(kidId);
  const password = generateKidPassword();
  const { error } = await createServiceClient().auth.admin.updateUserById(kidId, { password });
  if (error) throw new Error("Nieuw wachtwoord instellen mislukt.");
  return { name: kid.name, username: kid.username, password };
}

/** Wijzigt naam, plaatje, kleur en zakgeld van een kind. */
export async function updateKid(kidId: string, formData: FormData) {
  const { supabase } = await ownKid(kidId);
  const { error } = await supabase.from("kid_profiles").update(parseLook(formData)).eq("kid_id", kidId);
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}

/** Verwijdert het kindaccount met alles erin (het saldo, de potjes, de agenda). */
export async function deleteKid(kidId: string) {
  await ownKid(kidId);
  const { error } = await createServiceClient().auth.admin.deleteUser(kidId);
  if (error) throw new Error("Verwijderen mislukt. Probeer het nog eens.");
  revalidateKids();
  redirect("/dashboard/kinderen");
}

/** Boekt het ingestelde zakgeld als uitbetaald. */
export async function payAllowance(kidId: string) {
  const { supabase } = await ownKid(kidId);
  const { data: profile } = await supabase.from("kid_profiles").select("allowance_amount").eq("kid_id", kidId).maybeSingle();
  const amount = Number(profile?.allowance_amount ?? 0);
  if (!(amount > 0)) throw new Error("Stel eerst een bedrag voor het zakgeld in.");

  const { error } = await supabase
    .from("kid_transactions")
    .insert({ kid_id: kidId, date: todayISO(), amount, kind: "zakgeld", note: "Zakgeld", status: "goedgekeurd" });
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}

/** Ouder boekt zelf geld erbij of eraf (een cadeau van opa, een correctie). */
export async function addParentTransaction(kidId: string, formData: FormData) {
  const { supabase } = await ownKid(kidId);
  const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) >= 100000) throw new Error("Vul een geldig bedrag in (min voor eraf).");
  const note = String(formData.get("note") ?? "").trim().slice(0, 120) || null;

  const { error } = await supabase.from("kid_transactions").insert({
    kid_id: kidId,
    date: todayISO(),
    amount: roundMoney(amount),
    kind: "correctie",
    note,
    status: "goedgekeurd",
  });
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}

/** Keurt een bijverdienste of cadeau goed of af. Bij goedkeuren mag het bedrag nog aangepast worden. */
export async function reviewTransaction(id: string, approve: boolean, amount?: number) {
  await requireParent();
  const supabase = await createClient();
  const update: { status: string; amount?: number } = { status: approve ? "goedgekeurd" : "afgewezen" };
  if (approve && amount !== undefined) {
    if (!Number.isFinite(amount) || amount <= 0 || amount >= 100000) throw new Error("Vul een geldig bedrag in.");
    update.amount = roundMoney(amount);
  }
  const { error } = await supabase.from("kid_transactions").update(update).eq("id", id).eq("status", "in_afwachting");
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}

/** Keurt een spaardoel goed (dan kan er geld in) of af. */
export async function reviewGoal(id: string, approve: boolean) {
  await requireParent();
  const supabase = await createClient();
  const { error } = await supabase
    .from("kid_goals")
    .update({ status: approve ? "actief" : "afgewezen" })
    .eq("id", id)
    .eq("status", "voorstel");
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}

/** Het doel is gekocht: wat gespaard is gaat uit het potje en de aankoop komt als uitgave in het geldboekje. */
export async function markGoalBought(id: string, formData: FormData) {
  await requireParent();
  const supabase = await createClient();
  const { data: goal } = await supabase.from("kid_goals").select("id, kid_id, name, status").eq("id", id).maybeSingle();
  if (!goal || goal.status !== "actief") throw new Error("Dit spaarpotje kan niet als gekocht worden gemarkeerd.");

  const { data: deposits } = await supabase.from("kid_goal_deposits").select("amount").eq("goal_id", id);
  const saved = roundMoney((deposits ?? []).reduce((sum, d) => sum + Number(d.amount), 0));

  const priceRaw = String(formData.get("price") ?? "").replace(",", ".").trim();
  const price = priceRaw === "" ? saved : Number(priceRaw);
  if (!Number.isFinite(price) || price < 0 || price >= 100000) throw new Error("Vul een geldig bedrag in.");

  // Eerst het potje leeghalen (het geld is weer vrij), dan de aankoop boeken.
  if (saved > 0) {
    const { error } = await supabase.from("kid_goal_deposits").insert({ kid_id: goal.kid_id, goal_id: id, amount: -saved, date: todayISO() });
    if (error) throw new Error(friendlyError(error));
  }
  if (price > 0) {
    const { error } = await supabase.from("kid_transactions").insert({
      kid_id: goal.kid_id,
      date: todayISO(),
      amount: -roundMoney(price),
      kind: "uitgave",
      note: `Gekocht: ${goal.name}`,
      status: "goedgekeurd",
    });
    if (error) throw new Error(friendlyError(error));
  }
  const { error } = await supabase.from("kid_goals").update({ status: "gekocht" }).eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidateKids();
}
