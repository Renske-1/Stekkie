import { describe, expect, it } from "vitest";
import { closingLabel, closingSurplus } from "./monthClose";

describe("closingSurplus", () => {
  it("geeft wat er overbleef, naar beneden afgerond", () => {
    expect(closingSurplus({ income: 3000, spent: 2640.4, monthsWithData: 1 })).toBe(359);
  });

  it("geeft niets zonder ingelezen gegevens of inkomen", () => {
    expect(closingSurplus({ income: 3000, spent: 100, monthsWithData: 0 })).toBeNull();
    expect(closingSurplus({ income: 0, spent: 100, monthsWithData: 1 })).toBeNull();
  });

  it("geeft niets bij een tekort of een heel klein bedrag", () => {
    expect(closingSurplus({ income: 2000, spent: 2300, monthsWithData: 1 })).toBeNull();
    expect(closingSurplus({ income: 2000, spent: 1995, monthsWithData: 1 })).toBeNull();
    expect(closingSurplus({ income: 2000, spent: 1990, monthsWithData: 1 })).toBe(10);
  });

  it("maakt een leesbare notitie", () => {
    expect(closingLabel("20 sep t/m 19 okt")).toBe("overschot 20 sep t/m 19 okt");
  });
});
