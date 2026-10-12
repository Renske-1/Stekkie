import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safeRedirect";

describe("safeNextPath", () => {
  it("laat interne paden door", () => {
    expect(safeNextPath("/dashboard/budget")).toBe("/dashboard/budget");
    expect(safeNextPath("/reset-wachtwoord")).toBe("/reset-wachtwoord");
  });

  it("valt terug op het dashboard zonder waarde", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
  });

  it("weigert externe doelen", () => {
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
  });
});
