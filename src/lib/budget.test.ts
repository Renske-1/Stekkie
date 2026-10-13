import { describe, expect, it } from "vitest";
import { averageMonthly, isSeasonal, monthlyAmount, monthsLabel, moveInOrder, plannedInMonth } from "./budget";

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

describe("posten die alleen in bepaalde maanden tellen", () => {
  const kinderbijslag = { amount: 250, frequency: "jaar", months: [1, 4, 7, 10] };

  it("telt het hele bedrag alleen in de gekozen maanden", () => {
    expect(isSeasonal(kinderbijslag)).toBe(true);
    expect(plannedInMonth(kinderbijslag, 1)).toBe(250);
    expect(plannedInMonth(kinderbijslag, 4)).toBe(250);
    expect(plannedInMonth(kinderbijslag, 2)).toBe(0);
    expect(plannedInMonth(kinderbijslag, 12)).toBe(0);
  });

  it("rekent zonder maanden gewoon om naar een maandbedrag", () => {
    expect(isSeasonal({ months: null })).toBe(false);
    expect(isSeasonal({ months: [] })).toBe(false);
    expect(plannedInMonth({ amount: 300, frequency: "kwartaal", months: null }, 5)).toBe(100);
    expect(plannedInMonth({ amount: "1200", frequency: "jaar" }, 5)).toBe(100);
  });

  it("geeft het jaargemiddelde per maand", () => {
    expect(averageMonthly(kinderbijslag)).toBeCloseTo(83.333, 2);
    expect(averageMonthly({ amount: 100, frequency: "maand" })).toBe(100);
  });

  it("schrijft de maanden kort op, op volgorde", () => {
    expect(monthsLabel([10, 1, 7, 4])).toBe("jan, apr, jul, okt");
  });
});
