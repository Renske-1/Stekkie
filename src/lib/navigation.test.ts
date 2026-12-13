import { describe, expect, it } from "vitest";
import { RENOVATION_ONLY_KEYS, computeEffectiveNavGroups } from "./navigation";
import { BOEKJE_TABS, visibleTabs } from "./tabs";

const keysOf = (groups: ReturnType<typeof computeEffectiveNavGroups>) =>
  groups.flatMap((g) => g.links.map((l) => l.key));

describe("computeEffectiveNavGroups", () => {
  it("toont met verbouwingsmodus alle pagina's", () => {
    const keys = keysOf(computeEffectiveNavGroups(undefined, true));
    for (const key of RENOVATION_ONLY_KEYS) expect(keys).toContain(key);
  });

  it("verbergt de verbouwingspagina's zonder verbouwingsmodus", () => {
    const keys = keysOf(computeEffectiveNavGroups(undefined, false));
    for (const key of RENOVATION_ONLY_KEYS) expect(keys).not.toContain(key);
    expect(keys).toContain("budget");
    expect(keys).toContain("huishoudboekje");
    expect(keys).not.toContain("onvoorzien");
  });

  it("laat een eigen volgorde en naam zien", () => {
    const groups = computeEffectiveNavGroups(
      { order: { Financieel: ["sparen", "budget"] }, labels: { budget: "Mijn budget" } },
      true,
    );
    const financieel = groups.find((g) => g.id === "Financieel")!;
    expect(financieel.links.slice(0, 2).map((l) => l.key)).toEqual(["sparen", "budget"]);
    expect(financieel.links.find((l) => l.key === "budget")!.label).toBe("Mijn budget");
  });

  it("raakt geen enkele pagina kwijt door een eigen volgorde", () => {
    const all = keysOf(computeEffectiveNavGroups(undefined, true)).sort();
    const reordered = keysOf(computeEffectiveNavGroups({ order: { Huis: ["tips"] } }, true)).sort();
    expect(reordered).toEqual(all);
  });
});

describe("de indeling van het menu", () => {
  const groups = computeEffectiveNavGroups(undefined, true);

  it("heeft de groepen in een vaste volgorde", () => {
    expect(groups.map((g) => g.id)).toEqual(["Financieel", "Dagelijks", "Huis", "Bouw & verhuizen"]);
  });

  it("zet Bankafschrift, Terugblik, Extra inkomsten en Wat is normaal? niet meer in het menu: ze zijn tabbladen", () => {
    const keys = keysOf(groups);
    for (const gone of ["bank", "rekenhulp", "terugblik", "tijdlijn", "tips", "extra-inkomsten"]) expect(keys).not.toContain(gone);
  });

  it("toont Bouwkosten en Schenkingen alleen bij verbouwing", () => {
    const without = keysOf(computeEffectiveNavGroups(undefined, false));
    expect(without).not.toContain("kosten");
    expect(without).not.toContain("schenkingen");
    expect(keysOf(groups)).toContain("kosten");
  });

  it("houdt het menu zonder verbouwing kort", () => {
    expect(keysOf(computeEffectiveNavGroups(undefined, false)).length).toBeLessThanOrEqual(18);
  });

  it("laat niemand pagina's kwijtraken die eigen groepen heeft ingesteld zonder de nieuwe groep", () => {
    const custom = computeEffectiveNavGroups({ groups: [{ id: "Financieel", label: "Geld" }, { id: "Huis", label: "Thuis" }] }, true);
    const all = keysOf(custom);
    expect(all).toContain("agenda");
    expect(all).toContain("taken");
    expect(custom.find((g) => g.id === "Huis")!.links.map((l) => l.key)).toContain("agenda");
  });
});

describe("Extra inkomsten als tabblad van het Huishoudboekje", () => {
  it("houdt het Huishoudboekje gemarkeerd op de pagina Extra inkomsten", () => {
    const boekje = keysOf(computeEffectiveNavGroups(undefined, true)).includes("huishoudboekje");
    expect(boekje).toBe(true);
    const link = computeEffectiveNavGroups(undefined, true).flatMap((g) => g.links).find((l) => l.key === "huishoudboekje")!;
    expect(link.alsoActiveOn).toContain("/dashboard/extra-inkomsten");
  });

  it("slaat een oude opgeslagen volgorde met extra-inkomsten zonder fouten over", () => {
    const groups = computeEffectiveNavGroups({ order: { Financieel: ["extra-inkomsten", "budget"] } }, true);
    const financieel = groups.find((g) => g.id === "Financieel")!;
    expect(financieel.links[0].key).toBe("budget");
    expect(keysOf(groups)).not.toContain("extra-inkomsten");
  });

  it("verbergt het tabblad als het onderdeel uit staat", () => {
    expect(visibleTabs(BOEKJE_TABS, ["extra-inkomsten"]).map((t) => t.href)).not.toContain("/dashboard/extra-inkomsten");
    expect(visibleTabs(BOEKJE_TABS, []).map((t) => t.href)).toContain("/dashboard/extra-inkomsten");
  });
});

describe("Contracten & garanties", () => {
  it("staat in Huis, direct na Documenten", () => {
    const huis = computeEffectiveNavGroups(undefined, true).find((g) => g.id === "Huis")!.links.map((l) => l.key);
    expect(huis.indexOf("contracten")).toBe(huis.indexOf("documenten") + 1);
    const financieel = computeEffectiveNavGroups(undefined, true).find((g) => g.id === "Financieel")!.links.map((l) => l.key);
    expect(financieel).not.toContain("contracten");
  });
});
