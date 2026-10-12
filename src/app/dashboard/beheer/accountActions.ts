"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { friendlyError } from "@/lib/errors";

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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Vul een geldig e-mailadres in.");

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
