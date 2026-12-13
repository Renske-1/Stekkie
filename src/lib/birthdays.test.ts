import { describe, expect, it } from "vitest";
import { birthdayOccurrences, birthdayReminders, nextBirthday, turningAge, upcomingBirthdays, validDayInMonth, type Birthday } from "./birthdays";

const b = (over: Partial<Birthday> & { id: string }): Birthday => ({ name: over.id, month: 1, day: 1, birth_year: null, gift_budget: null, gift_idea: null, ...over });

describe("validDayInMonth", () => {
  it("kent de maandlengtes, met 29 februari", () => {
    expect(validDayInMonth(2, 29)).toBe(true);
    expect(validDayInMonth(2, 30)).toBe(false);
    expect(validDayInMonth(4, 31)).toBe(false);
    expect(validDayInMonth(12, 31)).toBe(true);
    expect(validDayInMonth(13, 1)).toBe(false);
    expect(validDayInMonth(1, 0)).toBe(false);
  });
});

describe("nextBirthday", () => {
  it("neemt dit jaar als het nog komt, ook vandaag zelf", () => {
    expect(nextBirthday(12, 5, "2026-11-05")).toEqual({ date: "2026-12-05", daysUntil: 30, year: 2026 });
    expect(nextBirthday(11, 5, "2026-11-05")).toMatchObject({ date: "2026-11-05", daysUntil: 0 });
  });

  it("neemt anders volgend jaar", () => {
    expect(nextBirthday(3, 12, "2026-11-05")).toMatchObject({ date: "2027-03-12", year: 2027 });
  });

  it("viert 29 februari in een gewoon jaar op 28 februari", () => {
    expect(nextBirthday(2, 29, "2026-11-05").date).toBe("2027-02-28");
    expect(nextBirthday(2, 29, "2027-11-05").date).toBe("2028-02-29");
  });
});

describe("turningAge", () => {
  it("rekent de leeftijd uit als het jaar bekend is", () => {
    expect(turningAge(1990, 2027)).toBe(37);
    expect(turningAge(null, 2027)).toBeNull();
  });
});

describe("upcomingBirthdays", () => {
  it("zet de dichtstbijzijnde bovenaan", () => {
    const list = upcomingBirthdays([b({ id: "later", month: 3, day: 1 }), b({ id: "snel", month: 11, day: 8 }), b({ id: "nu", month: 11, day: 5 })], "2026-11-05");
    expect(list.map((x) => x.id)).toEqual(["nu", "snel", "later"]);
  });
});

describe("birthdayReminders", () => {
  it("herinnert twee weken van tevoren met het budget", () => {
    const [r] = birthdayReminders([b({ id: "p", name: "Piet", month: 11, day: 15, birth_year: 1980, gift_budget: 30 })], "2026-11-05");
    expect(r.message).toMatch(/^Piet is over 10 dagen jarig \(wordt 46\), cadeaubudget .*30/);
    expect(r.id).toBe("verjaardag-p-2026-11-15-14");
  });

  it("herinnert op de dag zelf", () => {
    const [r] = birthdayReminders([b({ id: "p", name: "Piet", month: 11, day: 5 })], "2026-11-05");
    expect(r.message).toBe("Piet is vandaag jarig");
    expect(r.id).toBe("verjaardag-p-2026-11-05-0");
  });

  it("zwijgt als het nog ver weg is", () => {
    expect(birthdayReminders([b({ id: "p", month: 12, day: 25 })], "2026-11-05")).toEqual([]);
  });
});

describe("verjaardagen in de agenda", () => {
  it("toont een verjaardag elk jaar in het gekozen bereik", () => {
    const list = [b({ id: "p", name: "Piet", month: 1, day: 3, birth_year: 1990 })];
    const items = birthdayOccurrences(list, "2026-12-28", "2027-02-07");
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ date: "2027-01-03", title: "🎂 Piet jarig (wordt 37)", href: "/dashboard/verjaardagen" });
  });

  it("zet 29 februari in een gewoon jaar op 28 februari", () => {
    const items = birthdayOccurrences([b({ id: "s", name: "Sam", month: 2, day: 29 })], "2027-02-01", "2027-03-01");
    expect(items.map((i) => i.date)).toEqual(["2027-02-28"]);
  });

  it("laat verjaardagen buiten het bereik weg", () => {
    expect(birthdayOccurrences([b({ id: "p", month: 6, day: 1 })], "2026-12-01", "2026-12-31")).toEqual([]);
  });
});
