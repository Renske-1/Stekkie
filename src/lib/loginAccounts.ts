import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

// Gedeeld door kindaccounts en vertrouwde personen: inloggen met een gebruikersnaam, zonder dat die persoon een
// e-mailadres nodig heeft. Achter de schermen heeft zo'n account een adres dat nooit gebruikt wordt.

const WORDS = [
  "zon", "maan", "ster", "wolk", "regen", "bloem", "appel", "peer", "kikker", "vlinder", "beer", "vis",
  "boot", "trein", "taart", "koek", "draak", "uil", "paard", "konijn", "tulp", "berg", "strand", "gras",
];

/** Twee woorden en een getal: makkelijk te onthouden en over te typen. */
export function generateLoginPassword() {
  const pick = () => WORDS[randomInt(WORDS.length)];
  return `${pick()}-${pick()}-${randomInt(100, 1000)}`;
}

/** De adressen die we proberen voor een vertrouwd persoon, in volgorde. */
export function viewerEmailCandidates(username: string): string[] {
  return [`${username}@naaste.stekkie.example.com`, `${username}@naaste.onsstekkie.vercel.app`];
}

/** Is deze gebruikersnaam al in gebruik door een kind of een vertrouwd persoon? */
export async function usernameTaken(admin: SupabaseClient, username: string): Promise<boolean> {
  const [{ data: kid }, { data: viewer }] = await Promise.all([
    admin.from("kid_profiles").select("kid_id").ilike("username", username).maybeSingle(),
    admin.from("noodmap_viewers").select("viewer_id").ilike("username", username).maybeSingle(),
  ]);
  return Boolean(kid || viewer);
}

/**
 * Maakt een bevestigd account aan. De database weigert nieuwe accounts zonder uitnodiging; het adres zetten we
 * daarom alleen voor de duur van het aanmaken op de uitnodigingenlijst.
 */
export async function createInvitedUser(admin: SupabaseClient, candidates: string[], password: string): Promise<{ id: string; email: string }> {
  for (const email of candidates) {
    await admin.from("invited_emails").upsert({ email });
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    await admin.from("invited_emails").delete().eq("email", email);
    if (data?.user) return { id: data.user.id, email };
    if (error?.message.toLowerCase().includes("already")) {
      throw new Error("Deze gebruikersnaam is al in gebruik. Kies een andere.");
    }
  }
  throw new Error("Het account aanmaken is mislukt. Probeer het nog eens.");
}
