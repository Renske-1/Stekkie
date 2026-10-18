import { describe, expect, it } from "vitest";
import { RENOVATION_ONLY_KEYS, computeEffectiveNavGroups } from "./navigation";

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
