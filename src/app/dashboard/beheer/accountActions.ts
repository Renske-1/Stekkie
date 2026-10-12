"use server";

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
  if (!(await isAdmin())) throw new Error("Geen toegang.");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new Error("Vul een geldig e-mailadres in.");

  const supabase = await createClient();
  const { error: allowError } = await supabase.from("invited_emails").upsert({ email });
  if (allowError) throw new Error(friendlyError(allowError));

  const password = generatePassword();
  const { error } = await createServiceClient().auth.admin.createUser({ email, password, email_confirm: true });

  await supabase.from("invited_emails").delete().eq("email", email);

  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      throw new Error("Er bestaat al een account met dit e-mailadres.");
    }
    throw new Error("Account aanmaken mislukt. Probeer het nog eens.");
  }

  revalidatePath("/dashboard/beheer/accounts");
  return { email, password };
}

/** Geeft een bestaand account een nieuw tijdelijk wachtwoord, bv. als iemand het kwijt is. */
export async function resetAccountPassword(userId: string): Promise<NewCredentials> {
  if (!(await isAdmin())) throw new Error("Geen toegang.");

  const admin = createServiceClient();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError || !found.user?.email) throw new Error("Account niet gevonden.");

  const password = generatePassword();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) throw new Error("Nieuw wachtwoord instellen mislukt.");

  return { email: found.user.email, password };
}

/** Zorgt dat een beheeractie nooit het eigen (beheerders)account raakt. */
async function assertOtherAccount(userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");
  if (user.id === userId) throw new Error("Dit kan niet bij je eigen account.");

  const { data: settings } = await createServiceClient()
    .from("house_settings")
    .select("is_admin")
    .eq("user_id", userId)
    .maybeSingle();
  if (settings?.is_admin) throw new Error("Dit kan niet bij een beheerdersaccount.");
}

/** Wijzigt het e-mailadres van een account, direct bevestigd (er wordt geen mail verstuurd). */
export async function updateAccountEmail(userId: string, formData: FormData) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  await assertOtherAccount(userId);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new Error("Vul een geldig e-mailadres in.");

  const { error } = await createServiceClient().auth.admin.updateUserById(userId, { email, email_confirm: true });
  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      throw new Error("Er bestaat al een account met dit e-mailadres.");
    }
    throw new Error("E-mailadres wijzigen mislukt.");
  }

  revalidatePath("/dashboard/beheer/accounts");
}

/** Blokkeert of deblokkeert een account zonder iets te verwijderen: inloggen lukt dan niet meer. */
export async function setAccountBlocked(userId: string, blocked: boolean) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  await assertOtherAccount(userId);

  const { error } = await createServiceClient().auth.admin.updateUserById(userId, {
    ban_duration: blocked ? "876000h" : "none",
  });
  if (error) throw new Error("Wijzigen mislukt.");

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
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  await assertOtherAccount(userId);

  const admin = createServiceClient();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError || !found.user) throw new Error("Account niet gevonden.");
  if ((found.user.email ?? "").toLowerCase() !== confirmEmail.trim().toLowerCase()) {
    throw new Error("Het ingetypte e-mailadres klopt niet.");
  }

  for (const bucket of USER_BUCKETS) {
    const files = await listAllFiles(admin.storage, bucket, userId);
    for (let i = 0; i < files.length; i += 100) {
      await admin.storage.from(bucket).remove(files.slice(i, i + 100));
    }
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error("Account verwijderen mislukt. Probeer het nog eens.");

  revalidatePath("/dashboard/beheer/accounts");
}
