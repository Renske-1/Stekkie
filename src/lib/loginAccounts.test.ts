import { describe, expect, it } from "vitest";
import { PASSWORD_WORDS, generateLoginPassword } from "./loginAccounts";

describe("generateLoginPassword", () => {
  it("bestaat uit vier woorden en een getal van drie cijfers", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateLoginPassword()).toMatch(/^[a-z]+(-[a-z]+){3}-\d{3}$/);
    }
  });

  it("gebruikt alleen woorden uit de lijst, zonder dubbele woorden in de lijst", () => {
    expect(new Set(PASSWORD_WORDS).size).toBe(PASSWORD_WORDS.length);
    const words = generateLoginPassword().split("-").slice(0, 4);
    for (const w of words) expect(PASSWORD_WORDS).toContain(w);
  });

  it("is niet steeds hetzelfde", () => {
    const seen = new Set(Array.from({ length: 30 }, () => generateLoginPassword()));
    expect(seen.size).toBeGreaterThan(25);
  });

  it("heeft ruim genoeg mogelijkheden", () => {
    expect(PASSWORD_WORDS.length ** 4 * 900).toBeGreaterThan(1e11);
  });
});
