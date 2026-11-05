import { describe, expect, it } from "vitest";
import { checkReading, usageSegments, yearlyForecast } from "./energy";

const r = (date: string, reading: number) => ({ date, reading });

describe("usageSegments", () => {
  it("rekent het verbruik tussen twee standen en per dag", () => {
    const [s] = usageSegments([r("2026-10-01", 1000), r("2026-11-01", 1310)]);
    expect(s).toMatchObject({ from: "2026-10-01", to: "2026-11-01", days: 31, used: 310 });
    expect(s.perDay).toBeCloseTo(10, 5);
  });

  it("sorteert zelf op datum en slaat onmogelijke stappen over", () => {
    const segs = usageSegments([r("2026-12-01", 1500), r("2026-10-01", 1000), r("2026-11-01", 1200), r("2026-11-01", 1200)]);
    expect(segs.map((s) => s.used)).toEqual([200, 300]);
    expect(usageSegments([r("2026-10-01", 500), r("2026-11-01", 400)])).toEqual([]);
  });

  it("geeft niets bij één stand", () => {
    expect(usageSegments([r("2026-10-01", 500)])).toEqual([]);
  });
});

describe("yearlyForecast", () => {
  it("rekent het gemiddelde per dag door naar een jaar", () => {
    const segs = usageSegments([r("2026-10-01", 0), r("2026-10-31", 300)]);
    expect(yearlyForecast(segs)).toBeCloseTo(3650, 5);
  });

  it("zwijgt bij te weinig gemeten dagen", () => {
    expect(yearlyForecast(usageSegments([r("2026-10-01", 0), r("2026-10-08", 70)]))).toBeNull();
    expect(yearlyForecast([])).toBeNull();
  });

  it("gebruikt de laatste metingen", () => {
    const readings = Array.from({ length: 9 }, (_, i) => r(`2026-0${i + 1}-01`, i < 3 ? i * 1000 : 2000 + (i - 2) * 100));
    const forecast = yearlyForecast(usageSegments(readings))!;
    expect(forecast).toBeLessThan(2000);
  });
});

describe("checkReading", () => {
  const existing = [r("2026-10-01", 1000), r("2026-12-01", 1600)];

  it("accepteert een stand ertussen", () => {
    expect(checkReading(1300, "2026-11-01", existing)).toBeNull();
  });

  it("weigert een stand lager dan eerder", () => {
    expect(checkReading(900, "2026-11-01", existing)).toMatch(/lager/);
  });

  it("weigert een stand hoger dan later", () => {
    expect(checkReading(1700, "2026-11-01", existing)).toMatch(/hoger/);
  });

  it("accepteert de eerste stand en een stand erna", () => {
    expect(checkReading(10, "2026-11-01", [])).toBeNull();
    expect(checkReading(1700, "2027-01-01", existing)).toBeNull();
  });
});
