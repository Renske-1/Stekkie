import { UserError } from "@/lib/userError";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Het account waar de gedeelde gegevens van dit huishouden onder staan: de eigenaar als je partner
 * bent van iemand, anders jezelf. Valt terug op je eigen id zolang de database-functie ontbreekt.
 */
export async function getHouseholdOwnerId(supabase: SupabaseClient): Promise<string> {
  const { data, error } = await supabase.rpc("household_owner");
  if (!error && data) return data as string;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");
  return user.id;
}

/** Hetzelfde voor achtergrondtaken met de service-role-client, waar geen gebruiker is ingelogd. */
export async function resolveHouseholdOwner(admin: SupabaseClient, userId: string): Promise<string> {
  const { data } = await admin.from("household_members").select("owner_id").eq("member_id", userId).maybeSingle();
  return (data?.owner_id as string | undefined) ?? userId;
}
