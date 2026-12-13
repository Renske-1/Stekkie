import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Server-only. De toegangscode is een schermslot, maar de hash moet ook bij een gelekte database lastig te raden
 * zijn: een korte code heeft maar een paar duizend mogelijkheden, dus een snelle hash (SHA-256) is dan direct te
 * doorlopen. scrypt is bewust traag en gebruikt per code een eigen willekeurig zout.
 */
const PREFIX = "scrypt$";
const KEY_LENGTH = 32;

export const MIN_NEW_CODE_LENGTH = 6;

export function hashLockCode(code: string, salt: Buffer = randomBytes(16)) {
  const derived = scryptSync(code, salt, KEY_LENGTH);
  return `${PREFIX}${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

/** De oude vorm (SHA-256 met het gebruikers-id als zout), die nog bij bestaande codes staat. */
function legacyHash(code: string, userId: string) {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

const isLegacy = (stored: string) => !stored.startsWith(PREFIX);

/** Klopt de code? Werkt voor zowel nieuwe als oude hashes; `upgrade` is waar als de oude hash vervangen moet worden. */
export function checkLockCode(code: string, userId: string, stored: string): { ok: boolean; upgrade: boolean } {
  if (isLegacy(stored)) {
    const a = Buffer.from(legacyHash(code, userId));
    const b = Buffer.from(stored);
    const ok = a.length === b.length && timingSafeEqual(a, b);
    return { ok, upgrade: ok };
  }
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return { ok: false, upgrade: false };
  const expected = Buffer.from(hash, "base64url");
  const given = scryptSync(code, Buffer.from(salt, "base64url"), KEY_LENGTH);
  return { ok: expected.length === given.length && timingSafeEqual(expected, given), upgrade: false };
}

const MAX_ATTEMPTS = 5;
const BASE_LOCKOUT_SECONDS = 30;

/**
 * Wat er na een foute poging opgeslagen moet worden: na elke 5 foute pogingen een wachttijd
 * die steeds verdubbelt (30s, 60s, 120s, ...).
 */
export function failedAttemptUpdate(previousAttempts: number, now = Date.now()) {
  const attempts = previousAttempts + 1;
  const update: { lock_failed_attempts: number; lock_locked_until?: string } = { lock_failed_attempts: attempts };
  let lockedForSeconds: number | undefined;
  if (attempts % MAX_ATTEMPTS === 0) {
    lockedForSeconds = BASE_LOCKOUT_SECONDS * 2 ** (attempts / MAX_ATTEMPTS - 1);
    update.lock_locked_until = new Date(now + lockedForSeconds * 1000).toISOString();
  }
  return { update, lockedForSeconds };
}
