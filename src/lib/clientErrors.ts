import { userErrorText } from "./userError";

/**
 * Een pagina die al open stond toen Stekkie werd bijgewerkt, kent de acties van de nieuwe versie niet meer;
 * Next.js meldt dan dat een "Server Action" niet gevonden is. Dat is geen fout van de gebruiker: ververs volstaat.
 */
export function isStaleActionError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /Server Action .* was not found|Failed to find Server Action/i.test(message);
}

/** Geen internet: elke browser heeft daar zijn eigen Engelse tekst voor. */
const isConnectionError = (error: Error) => /failed to fetch|load failed|networkerror|network connection was lost/i.test(error.message);

/** De melding voor bij een mislukte actie: begrijpelijk, ook als de pagina verouderd is. */
export function actionErrorMessage(error: unknown, fallback: string) {
  if (isStaleActionError(error)) return "Stekkie is net bijgewerkt. Ververs de pagina (Ctrl+R of trek omlaag op je telefoon) en probeer het daarna opnieuw.";
  const text = userErrorText(error);
  if (text) return text;
  if (!(error instanceof Error)) return fallback;
  if (isConnectionError(error)) return "Geen verbinding. Controleer je internet en probeer het nog eens.";
  // Een digest betekent een onverwachte serverfout, en een TypeError e.d. is een fout in de code: die teksten zijn niet
  // voor de gebruiker bedoeld. Gewone fouten uit de browser zelf ("Het bestand is te groot") wel.
  if ("digest" in error || error.constructor !== Error) return fallback;
  return error.message || fallback;
}
