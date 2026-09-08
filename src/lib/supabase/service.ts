import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client voor achtergrondtaken zonder ingelogde gebruiker (bv. de cron-route).
 * Negeert RLS — nooit gebruiken in een pagina of client-aangeroepen server action, en altijd
 * expliciet op user_id filteren in de query zelf.
 */
export function createServiceClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
