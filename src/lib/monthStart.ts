import type { SupabaseClient } from "@supabase/supabase-js";
import { clampStartDay, DEFAULT_START_DAY } from "./period";

/**
 * De dag waarop de maand van dit huishouden begint (standaard de 1e). Met `ownerId` (voor de achtergrondtaken, die
 * zonder inlog draaien) wordt expliciet op het huishouden gefilterd; anders regelt de database dat.
 * Is de kolom er nog niet, dan is het gewoon de 1e.
 */
export async function getMonthStartDay(supabase: SupabaseClient, ownerId?: string): Promise<number> {
  try {
    let query = supabase.from("household_settings").select("month_start_day");
    if (ownerId) query = query.eq("owner_id", ownerId);
    const { data, error } = await query.maybeSingle();
    return error ? DEFAULT_START_DAY : clampStartDay(data?.month_start_day);
  } catch {
    return DEFAULT_START_DAY;
  }
}
