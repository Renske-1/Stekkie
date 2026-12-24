import { UserError } from "@/lib/userError";
import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

// Gedeeld door kindaccounts en vertrouwde personen: inloggen met een gebruikersnaam, zonder dat die persoon een
// e-mailadres nodig heeft. Achter de schermen heeft zo'n account een adres dat nooit gebruikt wordt.

export const PASSWORD_WORDS = [
  "zon", "maan", "ster", "wolk", "regen", "bloem", "appel", "peer", "kikker", "vlinder", "beer", "vis",
  "boot", "trein", "taart", "koek", "draak", "uil", "paard", "konijn", "tulp", "berg", "strand", "gras",
  "bos", "meer", "brug", "toren", "kasteel", "tent", "fiets", "bus", "auto", "vlieger", "ballon", "kaars",
  "lamp", "klok", "boek", "pen", "tas", "schoen", "sok", "muts", "jas", "hoed", "ring", "sleutel",
  "deur", "raam", "trap", "tuin", "hek", "schuur", "molen", "dijk", "sloot", "eiland", "duin", "heuvel",
  "kat", "hond", "muis", "vos", "haas", "egel", "mus", "merel", "zwaan", "eend", "kip", "koe",
  "schaap", "geit", "pony", "zebra", "tijger", "panda", "pinguin", "walvis", "dolfijn", "krab", "bij", "mier",
  "citroen", "banaan", "druif", "kers", "peren", "pruim", "meloen", "wortel", "tomaat", "soep", "brood", "kaas",
  "pizza", "pannenkoek", "ijsje", "snoep", "melk", "thee", "honing", "noot", "mais", "rijst", "taartje", "worst",
  "wind", "sneeuw", "mist", "storm", "bliksem", "regenboog", "ijs", "vuur", "zand", "steen", "veer", "schaduw",
];

/**
 * Vier woorden en een getal van drie cijfers: makkelijk over te typen, en met ruim 10^11 mogelijkheden niet te
 * raden. Voor een kind of vertrouwd persoon, die geen wachtwoordmanager gebruikt.
 */
export function generateLoginPassword() {
  const pick = () => PASSWORD_WORDS[randomInt(PASSWORD_WORDS.length)];
  return `${pick()}-${pick()}-${pick()}-${pick()}-${randomInt(100, 1000)}`;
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
      throw new UserError("Deze gebruikersnaam is al in gebruik. Kies een andere.");
    }
  }
  throw new UserError("Het account aanmaken is mislukt. Probeer het nog eens.");
}
