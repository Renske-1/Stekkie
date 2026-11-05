import { describe, expect, it } from "vitest";
import { findMovers } from "./insights";

describe("findMovers", () => {
  it("vindt een post die duidelijk hoger uitkwam dan gemiddeld", () => {
    const { up, down } = findMovers([{ label: "Boodschappen", current: 590, history: [500, 490, 510] }]);
    expect(down).toEqual([]);
    expect(up).toHaveLength(1);
    expect(up[0]).toMatchObject({ label: "Boodschappen", current: 590, average: 500, diff: 90 });
    expect(up[0].pct).toBeCloseTo(18, 5);
  });

  it("vindt een post die lager uitkwam", () => {
    const { down } = findMovers([{ label: "Kleding", current: 40, history: [150, 130] }]);
    expect(down[0]).toMatchObject({ label: "Kleding", diff: -100 });
  });

  it("negeert kleine schommelingen, kleine bedragen en te weinig geschiedenis", () => {
    const { up, down } = findMovers([
      { label: "Stabiel", current: 510, history: [500, 500, 500] },
      { label: "Klein bedrag", current: 20, history: [5, 5, 5] },
      { label: "Klein verschil in geld", current: 112, history: [100, 100, 100] },
      { label: "Nieuw", current: 900, history: [300] },
      { label: "Nieuwer", current: 900, history: [] },
    ]);
    expect(up).toEqual([]);
    expect(down).toEqual([]);
  });

  it("zet de grootste verschillen bovenaan en toont er hooguit drie", () => {
    const rows = ["a", "b", "c", "d"].map((label, i) => ({ label, current: 200 + i * 100, history: [100, 100] }));
    expect(findMovers(rows).up.map((m) => m.label)).toEqual(["d", "c", "b"]);
  });
});
