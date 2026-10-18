/**
 * Tweestapsverificatie (een code uit een authenticator-app). Het inlogniveau staat in het toegangsbewijs van de
 * sessie: "aal1" = alleen met wachtwoord ingelogd, "aal2" = ook de code ingevuld.
 */

export type AssuranceLevel = "aal1" | "aal2" | null;

/** Het inlogniveau uit een toegangsbewijs (JWT). Alleen lezen; de echtheid is al gecontroleerd door getUser(). */
export function levelFromAccessToken(token: string | null | undefined): AssuranceLevel {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const aal = (JSON.parse(atob(base64)) as { aal?: unknown }).aal;
    return aal === "aal2" ? "aal2" : aal === "aal1" ? "aal1" : null;
  } catch {
    return null;
  }
}

export const hasVerifiedFactor = (factors: { status: string }[] | null | undefined) => (factors ?? []).some((f) => f.status === "verified");

/** Moet deze sessie nog een code invullen? Ja als er tweestaps is ingesteld en de sessie nog niet op niveau 2 zit. */
export function needsSecondStep(accessToken: string | null | undefined, factors: { status: string }[] | null | undefined) {
  return hasVerifiedFactor(factors) && levelFromAccessToken(accessToken) !== "aal2";
}

/** Maakt van wat iemand typt een code van 6 cijfers (spaties en streepjes mogen), of null. */
export function normalizeTotpCode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}
