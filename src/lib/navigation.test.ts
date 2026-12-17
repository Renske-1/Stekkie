import { describe, expect, it } from "vitest";
import { RENOVATION_ONLY_KEYS, activeSection, computeNavSections, isLinkActive } from "./navigation";
import { BOEKJE_TABS, visibleTabs } from "./tabs";

const keysOf = (sections: ReturnType<typeof computeNavSections>) => sections.flatMap((s) => s.links.map((l) => l.key));

describe("de menuknoppen", () => {
  it("heeft zes knoppen zonder verbouwing (met Overzicht erbij)", () => {
    expect(computeNavSections(undefined, false).map((s) => s.id)).toEqual(["geld", "agenda", "eten", "huis", "papieren"]);
  });

  it("krijgt de knop Bouw alleen bij een verbouwing", () => {
    expect(computeNavSections(undefined, true).map((s) => s.id)).toContain("bouw");
    const keys = keysOf(computeNavSections(undefined, false));
    for (const key of RENOVATION_ONLY_KEYS) expect(keys).not.toContain(key);
  });

  it("zet samen wat bij elkaar hoort", () => {
    const byId = Object.fromEntries(computeNavSections(undefined, false).map((s) => [s.id, s.links.map((l) => l.key)]));
    expect(byId.geld).toEqual(["budget", "huishoudboekje", "sparen"]);
    expect(byId.agenda).toEqual(["agenda", "taken", "verjaardagen", "vuilnis"]);
    expect(byId.eten).toEqual(["boodschappenlijst", "maaltijden", "recepten"]);
    expect(byId.papieren).toEqual(["documenten", "contracten", "noodmap"]);
  });

  it("zet Bankafschrift, Terugblik, Extra inkomsten en Wat is normaal? niet als eigen tabblad: ze horen bij een pagina", () => {
    const keys = keysOf(computeNavSections(undefined, true));
    for (const gone of ["bank", "rekenhulp", "terugblik", "extra-inkomsten", "onvoorzien"]) expect(keys).not.toContain(gone);
  });
});

describe("eigen instellingen", () => {
  it("laat een eigen volgorde en naam zien", () => {
    const geld = computeNavSections({ order: { geld: ["sparen", "budget"] }, labels: { budget: "Mijn budget" } }, false)[0];
    expect(geld.links.map((l) => l.key)).toEqual(["sparen", "budget", "huishoudboekje"]);
    expect(geld.links.find((l) => l.key === "budget")!.label).toBe("Mijn budget");
  });

  it("negeert een opgeslagen volgorde uit het oude menu en verschuift nooit een pagina naar een andere knop", () => {
    const all = keysOf(computeNavSections(undefined, true));
    const odd = computeNavSections({ order: { Huis: ["agenda", "budget"], geld: ["agenda", "extra-inkomsten"] } }, true);
    expect(keysOf(odd)).toEqual(all);
    expect(odd.find((s) => s.id === "geld")!.links.map((l) => l.key)).not.toContain("agenda");
  });

  it("laat verborgen pagina's weg en een lege knop verdwijnt", () => {
    const sections = computeNavSections(undefined, false, ["boodschappenlijst", "maaltijden", "recepten", "taken"]);
    expect(sections.map((s) => s.id)).not.toContain("eten");
    expect(keysOf(sections)).not.toContain("taken");
  });
});

describe("welke knop actief is", () => {
  const sections = computeNavSections(undefined, false);

  it("vindt de knop ook op een tabblad van een pagina of een dieper gelegen pagina", () => {
    expect(activeSection(sections, "/dashboard/extra-inkomsten")?.id).toBe("geld");
    expect(activeSection(sections, "/dashboard/rekenhulp")?.id).toBe("geld");
    expect(activeSection(sections, "/dashboard/noodmap/financien")?.id).toBe("papieren");
    expect(activeSection(sections, "/dashboard")).toBeUndefined();
  });

  it("verwart geen pagina's met een gelijk begin", () => {
    const boodschappenlijst = sections.flatMap((s) => s.links).find((l) => l.key === "boodschappenlijst")!;
    expect(isLinkActive(boodschappenlijst, "/dashboard/boodschappen")).toBe(false);
  });
});

describe("Extra inkomsten als tabblad van het Huishoudboekje", () => {
  it("verbergt het tabblad als het onderdeel uit staat", () => {
    expect(visibleTabs(BOEKJE_TABS, ["extra-inkomsten"]).map((t) => t.href)).not.toContain("/dashboard/extra-inkomsten");
    expect(visibleTabs(BOEKJE_TABS, []).map((t) => t.href)).toContain("/dashboard/extra-inkomsten");
  });
});
