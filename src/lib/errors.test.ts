import { describe, expect, it } from "vitest";
import { friendlyError } from "./errors";

describe("friendlyError", () => {
  it("vertaalt bekende databasefouten", () => {
    expect(friendlyError({ message: "duplicate key value", code: "23505" })).toBe("Dit bestaat al.");
    expect(friendlyError({ message: "x", code: "23503" })).toContain("nog ergens anders voor gebruikt");
    expect(friendlyError({ message: "new row violates row-level security policy" })).toContain("Geen toegang");
    expect(friendlyError({ message: "TypeError: fetch failed" })).toContain("Geen verbinding");
  });

  it("lekt nooit de ruwe databasefout naar de gebruiker", () => {
    const text = friendlyError({ message: 'relation "secret_table" does not exist' });
    expect(text).not.toContain("secret_table");
  });
});
