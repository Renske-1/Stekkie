import { describe, expect, it } from "vitest";
import { budgetBars, seasonalIncomeThisMonth, setAsideNote, suggestedSetAside } from "./huishoudboekje";

const sections = [
  { id: "wonen", label: "Wonen", type: "uitgaven" },
  { id: "boodschappen", label: "Boodschappen", type: "uitgaven" },
  { id: "kleding", label: "Kleding", type: "uitgaven" },
  { id: "sparen", label: "Sparen", type: "uitgaven", role: "sparen" },
  { id: "salaris", label: "Salaris", type: "inkomsten" },
];

describe("budgetBars", () => {
  it("zet besteed tegenover begroot en geeft de stand per post", () => {
    const bars = budgetBars(sections, { boodschappen: 400, kleding: 100, wonen: 1000 }, { boodschappen: 214, kleding: 90, wonen: 1100 });
    expect(bars.map((b) => [b.label, b.status, b.left])).toEqual([
      ["Wonen", "over", -100],
      ["Boodschappen", "ruim", 186],
      ["Kleding", "bijna", 10],
    ]);
    expect(bars[1].ratio).toBeCloseTo(0.535, 3);
  });

  it("slaat sparen en inkomsten over", () => {
    const bars = budgetBars(sections, { sparen: 200, salaris: 3000 }, { sparen: 200 });
    expect(bars).toEqual([]);
  });

  it("toont uitgaven zonder budget apart en laat lege posten weg", () => {
    const bars = budgetBars(sections, { wonen: 1000 }, { kleding: 35 });
    expect(bars.map((b) => [b.label, b.status])).toEqual([
      ["Wonen", "ruim"],
      ["Kleding", "geen-budget"],
    ]);
  });
});

describe("seasonalIncomeThisMonth", () => {
  const items = [
    { id: "kb", name: "Kinderbijslag", amount: 250, section_id: "salaris", months: [1, 4, 7, 10] },
    { id: "loon", name: "Loon", amount: 3000, section_id: "salaris", months: null },
    { id: "schat", name: "Bonus", amount: 500, section_id: "salaris", months: [10], is_estimate: true },
    { id: "huur", name: "Kwartaalhuur", amount: 900, section_id: "wonen", months: [10] },
  ];

  it("geeft de inkomsten die deze maand aan de beurt zijn", () => {
    expect(seasonalIncomeThisMonth(items, new Set(["salaris"]), 10)).toEqual([{ id: "kb", name: "Kinderbijslag", amount: 250 }]);
  });

  it("geeft niets in een maand zonder", () => {
    expect(seasonalIncomeThisMonth(items, new Set(["salaris"]), 11)).toEqual([]);
  });
});

describe("opzij zetten", () => {
  it("maakt een herkenbare notitie en een voorstel van de helft", () => {
    expect(setAsideNote("Kinderbijslag")).toBe("Opzij gezet van Kinderbijslag");
    expect(suggestedSetAside(250)).toBe(125);
    expect(suggestedSetAside(99)).toBe(50);
    expect(suggestedSetAside(0)).toBe(0);
  });
});
