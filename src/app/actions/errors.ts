"use server";

import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/errorLog";

/** Meldt een fout die alleen in de browser optrad. Alleen voor ingelogde gebruikers, tegen misbruik. */
export async function reportClientError(message: string, path: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await logError({ source: "client", path, message: String(message) });
}
