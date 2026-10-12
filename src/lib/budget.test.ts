import { describe, expect, it } from "vitest";
import { monthlyAmount, moveInOrder } from "./budget";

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

describe("moveInOrder", () => {
  it("schuift een hoofdpost één plek op", () => {
    expect(moveInOrder(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveInOrder(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });

  it("laat de volgorde staan aan de randen of bij een onbekend id", () => {
    expect(moveInOrder(["a", "b"], "a", "up")).toEqual(["a", "b"]);
    expect(moveInOrder(["a", "b"], "b", "down")).toEqual(["a", "b"]);
    expect(moveInOrder(["a", "b"], "x", "down")).toEqual(["a", "b"]);
  });

  it("verandert de oorspronkelijke lijst niet", () => {
    const original = ["a", "b", "c"];
    moveInOrder(original, "a", "down");
    expect(original).toEqual(["a", "b", "c"]);
  });
});
