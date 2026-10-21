import { describe, expect, it } from "vitest";
import { dueDateInMonth, dueDateInPeriod, dueEntriesForMonth, isDueInMonth, type DueItemInput } from "./dueDates";

const item = (over: Partial<DueItemInput> & { id: string }): DueItemInput => ({
  name: over.id,
  section_id: "uit",
  amount: 100,
  frequency: "maand",
  months: null,
  is_estimate: false,
  pay_day: 1,
  ...over,
});

const types = { uit: "uitgaven", in: "inkomsten" };

describe("dueDateInMonth", () => {
  it("zet de dag in de maand", () => {
    expect(dueDateInMonth("2026-10", 25)).toBe("2026-10-25");
    expect(dueDateInMonth("2026-10", 1)).toBe("2026-10-01");
  });

  it("schuift een dag die niet bestaat naar het einde van de maand", () => {
    expect(dueDateInMonth("2026-02", 31)).toBe("2026-02-28");
    expect(dueDateInMonth("2028-02", 30)).toBe("2028-02-29");
    expect(dueDateInMonth("2026-04", 31)).toBe("2026-04-30");
  });
});

describe("isDueInMonth", () => {
  it("heeft een vaste dag nodig", () => {
    expect(isDueInMonth({ frequency: "maand", months: null, pay_day: null }, 3)).toBe(false);
  });

  it("telt maandelijkse posten elke maand en vaste maanden alleen dan", () => {
    expect(isDueInMonth({ frequency: "maand", months: null, pay_day: 5 }, 3)).toBe(true);
    expect(isDueInMonth({ frequency: "jaar", months: [1, 4, 7, 10], pay_day: 5 }, 4)).toBe(true);
    expect(isDueInMonth({ frequency: "jaar", months: [1, 4, 7, 10], pay_day: 5 }, 5)).toBe(false);
  });

  it("negeert posten verdeeld over het jaar, waarvan de maand onbekend is", () => {
    expect(isDueInMonth({ frequency: "kwartaal", months: null, pay_day: 5 }, 4)).toBe(false);
    expect(isDueInMonth({ frequency: "week", months: null, pay_day: 5 }, 4)).toBe(false);
  });
});

describe("dueEntriesForMonth", () => {
  const items = [
    item({ id: "huur", amount: 1000, pay_day: 1 }),
    item({ id: "zorg", amount: 150, pay_day: 25 }),
    item({ id: "salaris", section_id: "in", amount: 3000, pay_day: 24 }),
    item({ id: "schatting", is_estimate: true, pay_day: 10 }),
    item({ id: "zonderdag", pay_day: null }),
  ];

  it("zet alles op datum en vinkt aan wat voorbij is", () => {
    const entries = dueEntriesForMonth(items, types, "2026-10", "2026-10-14");
    expect(entries.map((e) => [e.id, e.date, e.status])).toEqual([
      ["huur", "2026-10-01", "verstreken"],
      ["salaris", "2026-10-24", "komt"],
      ["zorg", "2026-10-25", "komt"],
    ]);
    expect(entries.find((e) => e.id === "salaris")).toMatchObject({ kind: "inkomst", daysLeft: 10 });
  });

  it("vinkt de dag zelf al aan", () => {
    expect(dueEntriesForMonth(items, types, "2026-10", "2026-10-25").find((e) => e.id === "zorg")?.status).toBe("verstreken");
  });

  it("bevestigt met een bankregel van dezelfde post", () => {
    const entries = dueEntriesForMonth(items, types, "2026-10", "2026-10-26", [
      { date: "2026-10-27", amount: -150, item_id: "zorg" },
      { date: "2026-10-02", amount: -1000, item_id: "huur" },
      { date: "2026-10-03", amount: 50, item_id: "huur" },
    ]);
    expect(entries.find((e) => e.id === "zorg")).toMatchObject({ status: "gezien", seenOn: "2026-10-27" });
    expect(entries.find((e) => e.id === "huur")).toMatchObject({ status: "gezien", seenOn: "2026-10-02" });
  });

  it("let bij inkomsten op geld dat binnenkomt en negeert regels uit een andere maand", () => {
    const entries = dueEntriesForMonth(items, types, "2026-10", "2026-10-10", [
      { date: "2026-10-24", amount: -3000, item_id: "salaris" },
      { date: "2026-09-24", amount: 3000, item_id: "salaris" },
    ]);
    expect(entries.find((e) => e.id === "salaris")?.status).toBe("komt");
  });

  it("neemt een voorbije maand helemaal als afgeschreven en een toekomstige als nog te komen", () => {
    expect(dueEntriesForMonth(items, types, "2026-09", "2026-10-14").every((e) => e.status === "verstreken")).toBe(true);
    expect(dueEntriesForMonth(items, types, "2026-11", "2026-10-14").every((e) => e.status === "komt")).toBe(true);
  });
});

describe("een maand die op de 20e begint", () => {
  it("zet dagen vóór de startdag in de volgende kalendermaand", () => {
    expect(dueDateInPeriod("2026-10", 24, 20)).toBe("2026-10-24");
    expect(dueDateInPeriod("2026-10", 20, 20)).toBe("2026-10-20");
    expect(dueDateInPeriod("2026-10", 5, 20)).toBe("2026-11-05");
    expect(dueDateInPeriod("2026-12", 5, 20)).toBe("2027-01-05");
    expect(dueDateInPeriod("2026-10", 5, 1)).toBe("2026-10-05");
  });

  const items = [
    item({ id: "salaris", section_id: "in", amount: 3000, pay_day: 24 }),
    item({ id: "huur", amount: 1000, pay_day: 1 }),
    item({ id: "zorg", amount: 150, pay_day: 28 }),
  ];

  it("zet alles in de volgorde van de periode", () => {
    const entries = dueEntriesForMonth(items, types, "2026-10", "2026-10-26", [], 20);
    expect(entries.map((e) => [e.id, e.date, e.status])).toEqual([
      ["salaris", "2026-10-24", "verstreken"],
      ["zorg", "2026-10-28", "komt"],
      ["huur", "2026-11-01", "komt"],
    ]);
  });

  it("let bij een bankregel op de hele periode, niet op de kalendermaand", () => {
    const entries = dueEntriesForMonth(items, types, "2026-10", "2026-11-02", [{ date: "2026-11-01", amount: -1000, item_id: "huur" }], 20);
    expect(entries.find((e) => e.id === "huur")).toMatchObject({ status: "gezien", seenOn: "2026-11-01" });
    const outside = dueEntriesForMonth(items, types, "2026-10", "2026-11-02", [{ date: "2026-11-20", amount: -1000, item_id: "huur" }], 20);
    expect(outside.find((e) => e.id === "huur")?.status).toBe("verstreken");
  });
});
