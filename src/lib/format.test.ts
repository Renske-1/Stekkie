import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, currentMonth, currentWeekStart, daysBetween, monthRange, todayISO } from "./format";

describe("datumhulpen (Nederlandse tijd)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("todayISO gebruikt de Nederlandse datum, ook vlak na middernacht", () => {
    // 23:30 UTC op 29 maart 2026 is 01:30 zomertijd op 30 maart in Nederland.
    vi.setSystemTime(new Date("2026-03-29T23:30:00Z"));
    expect(todayISO()).toBe("2026-03-30");
    // In de winter is het één uur verschil.
    vi.setSystemTime(new Date("2026-01-10T23:30:00Z"));
    expect(todayISO()).toBe("2026-01-11");
    vi.setSystemTime(new Date("2026-01-10T22:30:00Z"));
    expect(todayISO()).toBe("2026-01-10");
  });

  it("currentMonth volgt de Nederlandse datum", () => {
    vi.setSystemTime(new Date("2026-02-28T23:30:00Z"));
    expect(currentMonth()).toBe("2026-03");
  });

  it("currentWeekStart geeft de maandag van de huidige week", () => {
    vi.setSystemTime(new Date("2026-10-14T10:00:00Z")); // woensdag
    expect(currentWeekStart()).toBe("2026-10-12");
    vi.setSystemTime(new Date("2026-10-18T10:00:00Z")); // zondag hoort bij de week ervoor
    expect(currentWeekStart()).toBe("2026-10-12");
    vi.setSystemTime(new Date("2026-01-04T23:30:00Z")); // zondag 23:30 UTC = maandag 00:30 in NL
    expect(currentWeekStart()).toBe("2026-01-05");
  });
});

describe("addDays / daysBetween / monthRange", () => {
  it("telt dagen op over maand- en jaargrenzen", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("daysBetween geeft aantal dagen, ook negatief", () => {
    expect(daysBetween("2026-10-12", "2026-10-15")).toBe(3);
    expect(daysBetween("2026-10-15", "2026-10-12")).toBe(-3);
  });

  it("monthRange kent schrikkeljaren", () => {
    expect(monthRange("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthRange("2028-02")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });
});

describe("maandtitels", () => {
  it("schrijft maanden overal hetzelfde, met hoofdletter", async () => {
    const { monthTitle, monthYearShort, shiftMonth } = await import("./format");
    expect(monthTitle("2026-10")).toBe("Oktober 2026");
    expect(monthYearShort("2026-10-15")).toBe("Oktober '26");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-03", 0)).toBe("2026-03");
  });
});
