/**
 * Alleen interne paden toestaan als doorstuurdoel: een "next" als https://evil.example of
 * //evil.example zou na het inloggen naar een andere site doorsturen.
 */
export function safeNextPath(requested: string | null, fallback = "/dashboard") {
  if (!requested) return fallback;
  return requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : fallback;
}
