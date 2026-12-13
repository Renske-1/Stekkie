import { describe, expect, it } from "vitest";
import { MODULES, enabledModules, hiddenAfterChoice } from "./modules";
import { NAV_GROUPS, TAB_ONLY_PAGE_KEYS } from "./navigation";

const allKeys = MODULES.map((m) => m.key);

describe("enabledModules", () => {
  it("heeft alles aan als er niets verborgen is", () => {
    expect(enabledModules([])).toEqual(allKeys);
    expect(enabledModules(null)).toEqual(allKeys);
  });

  it("zet een onderdeel uit zodra een van zijn pagina's verborgen is", () => {
    expect(enabledModules(["maaltijden"])).not.toContain("boodschappen");
    expect(enabledModules(["maaltijden"])).toContain("taken");
  });
});

describe("hiddenAfterChoice", () => {
  it("verbergt de pagina's van wat je niet kiest", () => {
    const hidden = hiddenAfterChoice([], ["taken"]);
    expect(hidden).toContain("boodschappenlijst");
    expect(hidden).toContain("maaltijden");
    expect(hidden).toContain("noodmap");
    expect(hidden).not.toContain("taken");
  });

  it("laat pagina's die niet bij een onderdeel horen met rust", () => {
    expect(hiddenAfterChoice(["agenda"], allKeys)).toEqual(["agenda"]);
  });

  it("haalt een eerder verborgen pagina weer tevoorschijn als je het onderdeel kiest", () => {
    expect(hiddenAfterChoice(["taken", "maaltijden"], allKeys)).toEqual([]);
  });

  it("is te herhalen zonder dubbele", () => {
    const once = hiddenAfterChoice([], ["taken"]);
    expect(hiddenAfterChoice(once, ["taken"])).toEqual(once);
  });
});

describe("alle pagina's van de onderdelen bestaan in het menu", () => {
  const keys = new Set([...NAV_GROUPS.flatMap((g) => g.links.map((l) => l.key)), ...TAB_ONLY_PAGE_KEYS]);
  it("elke sleutel verwijst naar een echte pagina", () => {
    for (const page of MODULES.flatMap((m) => m.pages)) expect(keys.has(page)).toBe(true);
  });
});
