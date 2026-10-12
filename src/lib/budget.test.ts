import { describe, expect, it } from "vitest";
import { monthlyAmount } from "./budget";

describe("monthlyAmount", () => {
  it("rekent frequenties om naar een maandbedrag", () => {
    expect(monthlyAmount(1200, "jaar")).toBe(100);
    expect(monthlyAmount(300, "kwartaal")).toBe(100);
    expect(monthlyAmount(100, "maand")).toBe(100);
    expect(monthlyAmount(12, "week")).toBeCloseTo(52, 5);
    expect(monthlyAmount(26, "tweeweken")).toBeCloseTo(56.333, 2);
    expect(monthlyAmount(50, "vierweken")).toBeCloseTo(54.1667, 3);
  });

  it("behandelt een onbekende frequentie als maandelijks", () => {
    expect(monthlyAmount(80, "onbekend")).toBe(80);
  });
});
