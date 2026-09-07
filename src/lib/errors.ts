type SupabaseError = { message: string; code?: string };

/** Vertaalt een ruwe Supabase/Postgres-foutmelding naar iets dat een gebruiker begrijpt. */
export function friendlyError(error: SupabaseError): string {
  const message = error.message ?? "";

  if (error.code === "23505" || message.includes("duplicate key")) {
    return "Dit bestaat al.";
  }
  if (error.code === "23503" || message.includes("foreign key")) {
    return "Dit kan niet, want het wordt nog ergens anders voor gebruikt.";
  }
  if (message.includes("row-level security") || message.includes("permission denied")) {
    return "Geen toegang. Probeer opnieuw in te loggen.";
  }
  if (message.includes("violates check constraint") || message.includes("violates not-null")) {
    return "Een van de ingevulde waarden is niet toegestaan. Controleer je invoer.";
  }
  if (message.includes("fetch failed") || message.includes("network")) {
    return "Geen verbinding — probeer het nogmaals.";
  }

  return "Er is iets misgegaan bij het opslaan. Probeer het nogmaals.";
}
