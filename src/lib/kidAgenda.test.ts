import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "./agenda";
import { kidAgendaItems } from "./kidAgenda";

const family: AgendaEvent = {
  id: "f1",
  title: "Naar oma",
  date: "2026-10-18",
  end_date: null,
  all_day: false,
  start_time: "14:00:00",
  end_time: null,
  for_whom: "samen",
  repeat: "geen",
  repeat_until: null,
  note: null,
};

describe("kidAgendaItems", () => {
  it("combineert gezin, eigen afspraken en verjaardagen op volgorde van dag", () => {
    const items = kidAgendaItems({
      familyEvents: [family],
      kidEvents: [{ id: "k1", title: "Zwemles", date: "2026-10-15", end_date: null, all_day: false, start_time: "16:30:00", end_time: "17:15:00" }],
      birthdays: [{ id: "b1", name: "Sam", birth_month: 10, birth_day: 20, birth_year: 2016 }],
      from: "2026-10-13",
      to: "2026-10-31",
    });
    expect(items.map((i) => [i.date, i.title, i.source, i.time])).toEqual([
      ["2026-10-15", "Zwemles", "ik", "16:30 – 17:15"],
      ["2026-10-18", "Naar oma", "gezin", "14:00"],
      ["2026-10-20", "Sam wordt 10", "verjaardag", "Hele dag"],
    ]);
  });

  it("toont een meerdaagse afspraak op elke dag binnen de periode", () => {
    const items = kidAgendaItems({
      familyEvents: [],
      kidEvents: [{ id: "k2", title: "Kamp", date: "2026-10-10", end_date: "2026-10-14", all_day: true, start_time: null, end_time: null }],
      birthdays: [],
      from: "2026-10-13",
      to: "2026-10-20",
    });
    expect(items.map((i) => i.date)).toEqual(["2026-10-13", "2026-10-14"]);
  });

  it("laat een verjaardag buiten de periode weg", () => {
    const items = kidAgendaItems({
      familyEvents: [],
      kidEvents: [],
      birthdays: [{ id: "b2", name: "Lotte", birth_month: 3, birth_day: 1, birth_year: null }],
      from: "2026-10-13",
      to: "2026-10-31",
    });
    expect(items).toEqual([]);
  });
});
