import { timingSafeEqual } from "node:crypto";

/** Vergelijkt de Authorization-header met het cron-geheim, zonder dat de vergelijkingstijd iets verraadt. */
export function isAuthorizedCron(authorization: string | null, secret: string | undefined): boolean {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(authorization);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
