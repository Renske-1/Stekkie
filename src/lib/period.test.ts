import { describe, expect, it } from "vitest";
import { clampStartDay, currentPeriod, dayInPeriod, daysInPeriod, periodLabelFor, periodRange, periodText, periodTitle } from "./period";

describe("clampStartDay", () => {
  it("neemt 1 t/m 28 over en valt anders terug op 1", () => {
    expect(clampStartDay(20)).toBe(20);
    expect(clampStartDay("25")).toBe(25);
    for (const bad of [0, 29, 31, -3, 2.5, "abc", null, undefined, NaN]) expect(clampStartDay(bad)).toBe(1);
  });
});

describe("periodRange", () => {
  it("is een gewone kalendermaand bij startdag 1", () => {
    expect(periodRange("2026-10", 1)).toEqual({ start: "2026-10-01", end: "2026-10-31" });
    expect(periodRange("2026-02", 1)).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(periodRange("2028-02", 1)).toEqual({ start: "2028-02-01", end: "2028-02-29" });
  });

  it("loopt van de startdag tot de dag ervoor in de volgende maand", () => {
    expect(periodRange("2026-10", 20)).toEqual({ start: "2026-10-20", end: "2026-11-19" });
    expect(periodRange("2026-12", 20)).toEqual({ start: "2026-12-20", end: "2027-01-19" });
    expect(periodRange("2026-01", 28)).toEqual({ start: "2026-01-28", end: "2026-02-27" });
  });

  it("sluit precies op elkaar aan", () => {
    const a = periodRange("2026-10", 20);
    const b = periodRange("2026-11", 20);
    expect(b.start).toBe("2026-11-20");
    expect(a.end).toBe("2026-11-19");
  });
});

describe("periodLabelFor", () => {
  it("rekent een datum bij de periode die op of voor die dag begon", () => {
    expect(periodLabelFor("2026-10-20", 20)).toBe("2026-10");
    expect(periodLabelFor("2026-10-31", 20)).toBe("2026-10");
    expect(periodLabelFor("2026-11-19", 20)).toBe("2026-10");
    expect(periodLabelFor("2026-11-20", 20)).toBe("2026-11");
    expect(periodLabelFor("2026-01-05", 20)).toBe("2025-12");
  });

  it("is de kalendermaand bij startdag 1", () => {
    expect(periodLabelFor("2026-10-01", 1)).toBe("2026-10");
    expect(periodLabelFor("2026-10-31", 1)).toBe("2026-10");
    expect(currentPeriod("2026-10-18", 1)).toBe("2026-10");
  });
});

describe("dagen in de periode", () => {
  it("telt de lengte en de hoeveelste dag het is", () => {
    expect(daysInPeriod("2026-10", 20)).toBe(31);
    expect(daysInPeriod("2026-11", 20)).toBe(30);
    expect(daysInPeriod("2026-02", 1)).toBe(28);
    expect(dayInPeriod("2026-10-20", 20)).toBe(1);
    expect(dayInPeriod("2026-11-19", 20)).toBe(31);
    expect(dayInPeriod("2026-10-18", 1)).toBe(18);
  });
});

describe("periodText en periodTitle", () => {
  it("zwijgt bij een kalendermaand", () => {
    expect(periodText("2026-10", 1)).toBeNull();
    expect(periodTitle("2026-10", 1)).toBe("Oktober 2026");
  });

  it("noemt de datums bij een eigen startdag", () => {
    expect(periodText("2026-10", 20)).toBe("20 okt t/m 19 nov");
    expect(periodTitle("2026-10", 20)).toBe("20 okt t/m 19 nov");
  });
});
