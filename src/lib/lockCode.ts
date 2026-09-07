import { createHash } from "crypto";

/**
 * Server-only. userId dient als per-gebruiker salt. Dit is een lichte
 * schermvergrendeling, geen wachtwoord-vervanger — een simpele hash volstaat.
 */
export function hashLockCode(code: string, userId: string) {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}
