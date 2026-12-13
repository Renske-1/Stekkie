import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { checkLockCode, failedAttemptUpdate, hashLockCode } from "./lockCode";

describe("foute pogingen", () => {
  it("telt op zonder wachttijd tot de vijfde poging", () => {
    expect(failedAttemptUpdate(0)).toEqual({ update: { lock_failed_attempts: 1 }, lockedForSeconds: undefined });
  });

  it("geeft na elke vijf foute pogingen een verdubbelende wachttijd", () => {
    const now = Date.UTC(2026, 0, 1);
    expect(failedAttemptUpdate(4, now).lockedForSeconds).toBe(30);
    expect(failedAttemptUpdate(4, now).update.lock_locked_until).toBe(new Date(now + 30_000).toISOString());
    expect(failedAttemptUpdate(9, now).lockedForSeconds).toBe(60);
    expect(failedAttemptUpdate(14, now).lockedForSeconds).toBe(120);
  });
});

const legacy = (code: string, userId: string) => createHash("sha256").update(`${userId}:${code}`).digest("hex");

describe("toegangscode-hash", () => {
  it("herkent de juiste code en weigert een andere", () => {
    const stored = hashLockCode("482913");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(checkLockCode("482913", "u1", stored)).toEqual({ ok: true, upgrade: false });
    expect(checkLockCode("482914", "u1", stored).ok).toBe(false);
  });

  it("geeft per code een ander zout", () => {
    expect(hashLockCode("123456")).not.toBe(hashLockCode("123456"));
  });

  it("blijft werken met een oude code en vraagt dan om te vernieuwen", () => {
    const stored = legacy("1234", "u1");
    expect(checkLockCode("1234", "u1", stored)).toEqual({ ok: true, upgrade: true });
    expect(checkLockCode("1235", "u1", stored)).toEqual({ ok: false, upgrade: false });
    expect(checkLockCode("1234", "andere-gebruiker", stored).ok).toBe(false);
  });

  it("weigert een kapotte waarde", () => {
    expect(checkLockCode("1234", "u1", "scrypt$alleen-zout").ok).toBe(false);
  });
});
