import { describe, expect, it } from "vitest";
import { parseAmount, quickOptions, QUICK_TOP } from "./quickExpense";

const sections = [
  { id: "i", label: "Inkomen", type: "inkomsten" },
  { id: "w", label: "Wonen ", type: "uitgaven", role: "wonen" },
  { id: "p", label: "Persoonlijk", type: "uitgaven" },
  { id: "s", label: "Sparen", type: "uitgaven", role: "sparen" },
];
const items = [
  { id: "huur", name: "Huur", section_id: "w" },
  { id: "eten", name: "Boodschappen", section_id: "p" },
  { id: "kleding", name: "Kleding", section_id: "p" },
  { id: "pot", name: "Spaarrekening", section_id: "s" },
];

describe("quickOptions", () => {
  it("volgt zonder gebruik het Vast budget, zonder inkomen en sparen", () => {
    const { top, groups } = quickOptions(sections, items, []);
    expect(top.map((p) => p.label)).toEqual(["Huur", "Boodschappen", "Kleding"]);
    expect(groups.map((g) => g.category)).toEqual(["Wonen", "Persoonlijk"]);
    expect(groups[1].posts.at(-1)).toMatchObject({ label: "Persoonlijk", itemId: null });
  });

  it("zet de meest gebruikte vooraan, ook een losse subpost", () => {
    const used = [
      { category: "Persoonlijk", item_id: "kleding" },
      { category: "Persoonlijk", item_id: "eten" },
      { category: "Persoonlijk", item_id: "eten" },
      { category: "Wonen", item_id: null },
      { category: "Wonen", item_id: "verwijderd" },
      { category: "Wonen", item_id: null },
      { category: "Bestaat niet", item_id: null },
    ];
    expect(quickOptions(sections, items, used).top.map((p) => p.key)).toEqual(["subpost:Wonen", "eten", "kleding", "huur"]);
  });

  it("toont er niet te veel, en werkt ook zonder Vast budget", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ id: `x${i}`, name: `Post ${i}`, section_id: "p" }));
    expect(quickOptions(sections, many, []).top).toHaveLength(QUICK_TOP);
    expect(quickOptions([], [], []).top.length).toBeGreaterThan(0);
  });
});

describe("parseAmount", () => {
  it("leest bedragen zoals je ze intikt", () => {
    expect(["12,50", "12.50", "7", "€ 1.250,00", "1.250", ",5", "3,"].map(parseAmount)).toEqual([12.5, 12.5, 7, 1250, 1250, 0.5, 3]);
  });
  it("weigert rommel, nul en min", () => {
    expect(["", ",", "abc", "0", "0,00", "-5", "1,2,3", "12,345", "999999999"].map(parseAmount)).toEqual(Array(9).fill(null));
  });
});
