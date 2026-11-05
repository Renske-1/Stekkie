import { describe, expect, it } from "vitest";
import { groupDeductible, parseDeductible } from "./deductible";

describe("parseDeductible", () => {
  it("neemt alleen bekende soorten", () => {
    expect(parseDeductible("zorg")).toBe("zorg");
    expect(parseDeductible("gift")).toBe("gift");
    expect(parseDeductible("")).toBeNull();
    expect(parseDeductible("rommel")).toBeNull();
    expect(parseDeductible(null)).toBeNull();
    expect(parseDeductible("toString")).toBeNull();
  });
});

describe("groupDeductible", () => {
  it("groepeert en telt op, in vaste volgorde", () => {
    const groups = groupDeductible([
      { date: "2026-03-01", description: "Tandarts", amount: 120, deductible: "zorg" },
      { date: "2026-04-01", description: "Collecte", amount: "25.50", deductible: "gift" },
      { date: "2026-05-01", description: "Fysio", amount: 80, deductible: "zorg" },
      { date: "2026-06-01", description: "Boodschappen", amount: 60, deductible: null },
    ]);
    expect(groups.map((g) => [g.kind, g.total, g.rows.length])).toEqual([["zorg", 200, 2], ["gift", 25.5, 1]]);
  });

  it("geeft niets als er niets gemarkeerd is", () => {
    expect(groupDeductible([{ date: "2026-01-01", description: null, amount: 5, deductible: null }])).toEqual([]);
  });
});
