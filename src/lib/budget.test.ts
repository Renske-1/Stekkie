import { describe, expect, it } from "vitest";
import { averageMonthly, isSeasonal, monthlyAmount, monthsLabel, moveInOrder, moveSection, placeItem, sortItems, categoryFor, groupTotals, itemGroup, sectionGroup, plannedInMonth } from "./budget";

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

describe("kopjes", () => {
  it("verdeelt uitgaven over de kopjes, los van inkomsten", () => {
    expect(["normaal", "wonen", "reservering", "onderhoud", "buffer", "sparen"].map(sectionGroup)).toEqual([
      "vast", "vast", "reservering", "onderhoud", "buffer", "sparen",
    ]);
    const sections = [
      { id: "i", type: "inkomsten" as const, role: "normaal" as const },
      { id: "w", type: "uitgaven" as const, role: "wonen" as const },
      { id: "v", type: "uitgaven" as const, role: "normaal" as const },
      { id: "s", type: "uitgaven" as const, role: "sparen" as const },
    ];
    const post = (section_id: string, amount: number, category?: string) => ({ section_id, amount, category, frequency: "maand", is_estimate: false });
    const items = [post("i", 3000), post("w", 1000), post("v", 200), post("s", 100)];
    expect(groupTotals(sections, items, 1).split).toBe(false);
    const met = groupTotals(sections, [...items, post("v", 50, "onderhoud"), { ...post("v", 999, "buffer"), is_estimate: true }], 1);
    expect(met.split).toBe(true);
    expect(met.totals).toEqual({ vast: 1200, reservering: 0, onderhoud: 50, buffer: 0, sparen: 100 });
  });

  it("laat de categorie van een post voorgaan op die van de hoofdpost, behalve bij sparen", () => {
    const vast = { type: "uitgaven" as const, role: "normaal" as const };
    expect(itemGroup({}, vast)).toBe("vast");
    expect(itemGroup({ category: "reservering" }, vast)).toBe("reservering");
    expect(itemGroup({ category: "onzin" }, vast)).toBe("vast");
    expect(itemGroup({ category: "reservering" }, { type: "uitgaven", role: "sparen" })).toBe("sparen");
    expect(categoryFor("reservering", "normaal")).toBe("reservering");
    expect(categoryFor("vast", "wonen")).toBeNull();
    expect(categoryFor("vast", "buffer")).toBe("vast");
    expect(categoryFor("onderhoud", "sparen")).toBeNull();
  });

  it("schuift alleen binnen de eigen groep, met elk kopje op zijn vaste plek", () => {
    const sections = [
      { id: "a", role: "normaal" },
      { id: "x", role: "buffer" },
      { id: "b", role: "wonen" },
      { id: "y", role: "buffer" },
    ];
    expect(moveSection(sections, "b", "up")).toEqual(["b", "a", "x", "y"]);
    expect(moveSection(sections, "y", "up")).toEqual(["a", "b", "y", "x"]);
    expect(moveSection(sections, "b", "down")).toBeNull();
    expect(moveSection(sections, "x", "up")).toBeNull();
    expect(moveSection(sections, "onbekend", "up")).toBeNull();
    const metOnderhoud = [...sections, { id: "o", role: "onderhoud" }, { id: "p", role: "onderhoud" }];
    expect(moveSection(metOnderhoud, "p", "up")).toEqual(["a", "b", "p", "o", "x", "y"]);
    expect(moveSection(metOnderhoud, "o", "up")).toBeNull();
  });
});

describe("posten slepen", () => {
  const items = [
    { id: "a", section_id: "1" },
    { id: "b", section_id: "1" },
    { id: "c", section_id: "2" },
  ];
  const show = (list: typeof items) => list.map((i) => i.id + i.section_id).join(" ");

  it("zet een post in een andere hoofdpost of op een andere plek", () => {
    expect(show(placeItem(items, "a", "2", "c"))).toBe("b1 a2 c2");
    expect(show(placeItem(items, "a", "2", null))).toBe("b1 c2 a2");
    expect(show(placeItem(items, "b", "1", "a"))).toBe("b1 a1 c2");
    expect(placeItem(items, "a", "1", "a")).toBe(items);
    expect(placeItem(items, "x", "1", null)).toBe(items);
  });

  it("zet posten zonder plek onderaan, in de bestaande volgorde", () => {
    const list = [{ id: "a" }, { id: "b", sort_order: 1 }, { id: "c", sort_order: null }, { id: "d", sort_order: 0 }];
    expect(sortItems(list).map((i) => i.id)).toEqual(["d", "b", "a", "c"]);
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
