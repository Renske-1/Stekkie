import { describe, expect, it } from "vitest";
import { DEFAULT_EXPENSE_CATEGORIES, expenseCategoriesFrom, matchCategory } from "./expenseCategories";

describe("expenseCategoriesFrom", () => {
  it("neemt alleen uitgaven-hoofdposten, zonder sparen, in dezelfde volgorde", () => {
    const sections = [
      { label: "Inkomen", type: "inkomsten" },
      { label: "Wonen", type: "uitgaven", role: "wonen" },
      { label: "Sparen", type: "uitgaven", role: "sparen" },
      { label: " Vervoer ", type: "uitgaven" },
      { label: "Wonen", type: "uitgaven" },
    ];
    expect(expenseCategoriesFrom(sections)).toEqual(["Wonen", "Vervoer"]);
  });

  it("valt terug op een standaardlijst als er geen hoofdposten zijn", () => {
    expect(expenseCategoriesFrom([])).toEqual(DEFAULT_EXPENSE_CATEGORIES);
    expect(expenseCategoriesFrom([{ label: "Inkomen", type: "inkomsten" }])).toEqual(DEFAULT_EXPENSE_CATEGORIES);
  });
});

describe("matchCategory", () => {
  const categories = ["Wonen", "Vervoer", "Zorg", "Dieren", "Overig"];

  it("vindt een hoofdpost met dezelfde naam, ongeacht hoofdletters", () => {
    expect(matchCategory("auto", ["Boodschappen", "AUTO"])).toBe("AUTO");
  });

  it("vindt een passende hoofdpost via gangbare namen", () => {
    expect(matchCategory("Auto", categories)).toBe("Vervoer");
    expect(matchCategory("Gezondheid", categories)).toBe("Zorg");
    expect(matchCategory("Huis & tuin", categories)).toBe("Wonen");
    expect(matchCategory("Huisdier", categories)).toBe("Dieren");
  });

  it("geeft null als er niets past", () => {
    expect(matchCategory("Kleding", categories)).toBeNull();
    expect(matchCategory("Onbekend", categories)).toBeNull();
  });
});
