import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, OVERVIEW_BLOCKS, moveBlock, sanitizeLayout, visibleBlocks } from "./overviewLayout";

const keys = OVERVIEW_BLOCKS.map((b) => b.key);

describe("sanitizeLayout", () => {
  it("geeft de standaard bij niets of rommel", () => {
    expect(sanitizeLayout(null)).toEqual(DEFAULT_LAYOUT);
    expect(sanitizeLayout("tekst")).toEqual(DEFAULT_LAYOUT);
    expect(sanitizeLayout([])).toEqual(DEFAULT_LAYOUT);
  });

  it("neemt een eigen volgorde over en zet ontbrekende blokken achteraan", () => {
    const layout = sanitizeLayout({ order: ["grafieken", "snel"], hidden: ["woonlasten"] });
    expect(layout.order.slice(0, 2)).toEqual(["grafieken", "snel"]);
    expect([...layout.order].sort()).toEqual([...keys].sort());
    expect(layout.hidden).toEqual(["woonlasten"]);
  });

  it("laat onbekende blokken en dubbelen vallen", () => {
    const layout = sanitizeLayout({ order: ["snel", "snel", "onzin", 5], hidden: ["onzin", "cijfers", "cijfers"] });
    expect(layout.order.filter((k) => k === "snel")).toHaveLength(1);
    expect(layout.order).not.toContain("onzin");
    expect(layout.hidden).toEqual(["cijfers"]);
  });
});

describe("visibleBlocks", () => {
  it("laat verborgen blokken weg en houdt de volgorde", () => {
    const layout = sanitizeLayout({ order: ["maand", "snel"], hidden: ["snel", "bouw"] });
    expect(visibleBlocks(layout)[0]).toBe("maand");
    expect(visibleBlocks(layout)).not.toContain("snel");
    expect(visibleBlocks(layout)).not.toContain("bouw");
  });
});

describe("moveBlock", () => {
  it("schuift een blok op en neer", () => {
    expect(moveBlock(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveBlock(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });

  it("laat de volgorde staan aan de randen of bij een onbekend blok", () => {
    expect(moveBlock(["a", "b"], "a", "up")).toEqual(["a", "b"]);
    expect(moveBlock(["a", "b"], "b", "down")).toEqual(["a", "b"]);
    expect(moveBlock(["a", "b"], "z", "up")).toEqual(["a", "b"]);
  });
});

describe("standaard Overzicht", () => {
  it("toont zonder eigen keuze alleen de rustige blokken (en de bouw)", () => {
    expect(visibleBlocks(sanitizeLayout(null))).toEqual(["snel", "binnenkort", "potjes", "maand", "bouw"]);
  });

  it("zet de potjes bij een eerder opgeslagen indeling na Vandaag en binnenkort", () => {
    expect(sanitizeLayout({ order: ["maand", "binnenkort", "snel"], hidden: [] }).order.slice(0, 4)).toEqual(["maand", "binnenkort", "potjes", "snel"]);
  });

  it("houdt een eigen keuze zoals hij was", () => {
    expect(sanitizeLayout({ order: keys, hidden: [] }).hidden).toEqual([]);
  });
});
