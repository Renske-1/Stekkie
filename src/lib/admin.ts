import { createClient } from "./supabase/server";

/**
 * Of de ingelogde gebruiker het beheerdersaccount is (house_settings.is_admin). Bedoeld om
 * nieuwe functies achter te verbergen tot ze via een preview-deploy goedgekeurd en uitgerold
 * zijn naar alle accounts — gewone gebruikers krijgen alleen hun eigen weergave-instellingen.
 */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("house_settings").select("is_admin").maybeSingle();
  return data?.is_admin ?? false;
}
