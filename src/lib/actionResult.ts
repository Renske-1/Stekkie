/**
 * Een uitkomst van een serveractie zonder te gooien. In de live versie verbergt Next de tekst van een gegooide fout
 * ("Minified React error #441"), dus een fout die de gebruiker moet lezen geven we zo terug.
 */
export type ActionResult<T> = { ok: true; value: T } | { ok: false; error: string };

export async function attempt<T>(fn: () => Promise<T>, fallback = "Er ging iets mis. Probeer het nog eens."): Promise<ActionResult<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    const message = err instanceof Error ? err.message : "";
    if (timeout) return { ok: false, error: "Dat duurde te lang. Probeer het nog eens." };
    return { ok: false, error: message && !message.startsWith("fetch failed") ? message : fallback };
  }
}
