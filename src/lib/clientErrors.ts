/**
 * Een pagina die al open stond toen Stekkie werd bijgewerkt, kent de acties van de nieuwe versie niet meer;
 * Next.js meldt dan dat een "Server Action" niet gevonden is. Dat is geen fout van de gebruiker: ververs volstaat.
 */
export function isStaleActionError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /Server Action .* was not found|Failed to find Server Action/i.test(message);
}

/** De melding voor bij een mislukte actie: begrijpelijk, ook als de pagina verouderd is. */
export function actionErrorMessage(error: unknown, fallback: string) {
  if (isStaleActionError(error)) return "Stekkie is net bijgewerkt. Ververs de pagina (Ctrl+R of trek omlaag op je telefoon) en probeer het daarna opnieuw.";
  return error instanceof Error && error.message ? error.message : fallback;
}
