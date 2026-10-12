import { describe, expect, it } from "vitest";
import { monthGridRange, occurrencesBetween, timeLabel, type AgendaEvent } from "./agenda";

const base: AgendaEvent = {
  id: "e1",
  title: "Afspraak",
  date: "2026-10-12",
  end_date: null,
  all_day: true,
  start_time: null,
  end_time: null,
  for_whom: "samen",
  repeat: "geen",
  repeat_until: null,
  note: null,
};

const dates = (events: AgendaEvent[], start: string, end: string) => occurrencesBetween(events, start, end).map((o) => o.date);

describe("occurrencesBetween", () => {
  it("geeft een eenmalige afspraak alleen binnen de periode", () => {
    expect(dates([base], "2026-10-01", "2026-10-31")).toEqual(["2026-10-12"]);
    expect(dates([base], "2026-11-01", "2026-11-30")).toEqual([]);
  });

  it("geeft een meerdaagse afspraak voor elke dag, ook als hij de periode instapt", () => {
    const vakantie = { ...base, date: "2026-10-30", end_date: "2026-11-02" };
    expect(dates([vakantie], "2026-10-01", "2026-10-31")).toEqual(["2026-10-30", "2026-10-31"]);
    expect(dates([vakantie], "2026-11-01", "2026-11-30")).toEqual(["2026-11-01", "2026-11-02"]);
  });

  it("herhaalt wekelijks, ook als de afspraak lang geleden begon", () => {
    const wekelijks = { ...base, date: "2025-01-06", repeat: "wekelijks" as const };
    expect(dates([wekelijks], "2026-10-01", "2026-10-31")).toEqual(["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"]);
  });

  it("herhaalt maandelijks en pakt bij een korte maand de laatste dag", () => {
    const maandelijks = { ...base, date: "2026-01-31", repeat: "maandelijks" as const };
    expect(dates([maandelijks], "2026-02-01", "2026-02-28")).toEqual(["2026-02-28"]);
    expect(dates([maandelijks], "2026-04-01", "2026-04-30")).toEqual(["2026-04-30"]);
    expect(dates([maandelijks], "2026-05-01", "2026-05-31")).toEqual(["2026-05-31"]);
  });

  it("herhaalt jaarlijks, ook voor 29 februari", () => {
    const verjaardag = { ...base, date: "2024-02-29", repeat: "jaarlijks" as const };
    expect(dates([verjaardag], "2026-02-01", "2026-02-28")).toEqual(["2026-02-28"]);
    expect(dates([verjaardag], "2028-02-01", "2028-02-29")).toEqual(["2028-02-29"]);
    expect(dates([verjaardag], "2026-03-01", "2026-12-31")).toEqual([]);
  });

  it("begint nooit voor de eerste datum en stopt na repeat_until", () => {
    const wekelijks = { ...base, date: "2026-10-12", repeat: "wekelijks" as const, repeat_until: "2026-10-26" };
    expect(dates([wekelijks], "2026-09-01", "2026-12-31")).toEqual(["2026-10-12", "2026-10-19", "2026-10-26"]);
    const jaarlijks = { ...base, date: "2026-10-12", repeat: "jaarlijks" as const };
    expect(dates([jaarlijks], "2025-10-01", "2025-10-31")).toEqual([]);
  });

  it("sorteert op dag, dan hele-dagafspraken, dan tijd", () => {
    const events: AgendaEvent[] = [
      { ...base, id: "a", title: "Tandarts", date: "2026-10-12", all_day: false, start_time: "14:00:00" },
      { ...base, id: "b", title: "Verjaardag", date: "2026-10-12" },
      { ...base, id: "c", title: "Fysio", date: "2026-10-12", all_day: false, start_time: "09:30:00" },
      { ...base, id: "d", title: "Eerder", date: "2026-10-11" },
    ];
    expect(occurrencesBetween(events, "2026-10-01", "2026-10-31").map((o) => o.event.title)).toEqual([
      "Eerder",
      "Verjaardag",
      "Fysio",
      "Tandarts",
    ]);
  });
});

describe("timeLabel", () => {
  it("toont de tijd of Hele dag", () => {
    expect(timeLabel(base)).toBe("Hele dag");
    expect(timeLabel({ ...base, all_day: false, start_time: "14:00:00" })).toBe("14:00");
    expect(timeLabel({ ...base, all_day: false, start_time: "14:00:00", end_time: "15:30:00" })).toBe("14:00 – 15:30");
  });
});

describe("monthGridRange", () => {
  it("begint op de maandag voor de eerste en eindigt op de zondag na de laatste", () => {
    // Oktober 2026 begint op een donderdag en eindigt op een zaterdag: 5 weken.
    expect(monthGridRange("2026-10")).toMatchObject({ gridStart: "2026-09-28", gridEnd: "2026-11-01", weeks: 5 });
    // Februari 2027 begint op maandag en is precies 4 weken.
    expect(monthGridRange("2027-02")).toMatchObject({ gridStart: "2027-02-01", gridEnd: "2027-02-28", weeks: 4 });
  });
});
