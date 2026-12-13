import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "./agenda";
import { buildIcs, escapeText, foldLine } from "./ics";

const base: AgendaEvent = {
  id: "abc",
  title: "Tandarts",
  date: "2026-10-14",
  end_date: null,
  all_day: true,
  start_time: null,
  end_time: null,
  for_whom: "samen",
  repeat: "geen",
  repeat_until: null,
  note: null,
};
const names = { person1: "Renske", person2: "Tom" };
const now = new Date("2026-10-12T08:00:00Z");

describe("escapeText", () => {
  it("escapet tekens met een betekenis in iCalendar", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });
});

describe("foldLine", () => {
  it("laat korte regels staan en vouwt lange regels op 75 bytes", () => {
    expect(foldLine("kort")).toBe("kort");
    const folded = foldLine("X".repeat(200));
    for (const part of folded.split("\r\n")) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe("X".repeat(200));
  });

  it("knipt geen tekens met meerdere bytes doormidden", () => {
    const folded = foldLine("é".repeat(120));
    expect(folded.replace(/\r\n /g, "")).toBe("é".repeat(120));
  });
});

describe("buildIcs", () => {
  it("maakt een geldige agenda met CRLF-regeleinden", () => {
    const ics = buildIcs([base], names, now);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("UID:abc@onsstekkie.vercel.app");
    expect(ics).toContain("DTSTAMP:20261012T080000Z");
    expect(ics).not.toMatch(/[^\r]\n/);
  });

  it("zet een hele dag met de dag erna als einde", () => {
    const ics = buildIcs([base], names, now);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261014");
    expect(ics).toContain("DTEND;VALUE=DATE:20261015");
  });

  it("neemt meerdere dagen mee tot en met de einddatum", () => {
    const ics = buildIcs([{ ...base, date: "2026-10-30", end_date: "2026-11-02" }], names, now);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261030");
    expect(ics).toContain("DTEND;VALUE=DATE:20261103");
  });

  it("zet een afspraak met tijd, en geeft zonder eindtijd een uur", () => {
    const met = buildIcs([{ ...base, all_day: false, start_time: "14:30:00", end_time: "15:15:00" }], names, now);
    expect(met).toContain("DTSTART:20261014T143000");
    expect(met).toContain("DTEND:20261014T151500");
    const zonder = buildIcs([{ ...base, all_day: false, start_time: "23:30:00" }], names, now);
    expect(zonder).toContain("DTEND:20261015T003000");
  });

  it("voegt herhaling en einddatum toe", () => {
    const ics = buildIcs([{ ...base, repeat: "wekelijks", repeat_until: "2026-12-31" }], names, now);
    expect(ics).toContain("RRULE:FREQ=WEEKLY;UNTIL=20261231");
    const timed = buildIcs(
      [{ ...base, all_day: false, start_time: "09:00:00", repeat: "jaarlijks", repeat_until: "2030-01-01" }],
      names,
      now,
    );
    expect(timed).toContain("RRULE:FREQ=YEARLY;UNTIL=20300101T235959");
  });

  it("zet voor wie en de notitie in de beschrijving", () => {
    const ics = buildIcs([{ ...base, for_whom: "person2", note: "Neem pas mee, graag" }], names, now);
    expect(ics).toContain("DESCRIPTION:Voor: Tom\\nNeem pas mee\\, graag");
  });
});

describe("verjaardagen in de agendafeed", () => {
  it("zet een verjaardag als jaarlijks terugkerende hele dag", () => {
    const ics = buildIcs([], names, now, [{ id: "p1", name: "Piet", month: 3, day: 7, birth_year: 1990 }]);
    expect(ics).toContain("UID:verjaardag-p1@onsstekkie.vercel.app");
    expect(ics).toContain("DTSTART;VALUE=DATE:19900307");
    expect(ics).toContain("DTEND;VALUE=DATE:19900308");
    expect(ics).toContain("RRULE:FREQ=YEARLY");
    expect(ics).toContain("SUMMARY:🎂 Piet jarig");
  });

  it("laat 29 februari in gewone jaren op de laatste dag van februari vallen", () => {
    const ics = buildIcs([], names, now, [{ id: "s", name: "Sam", month: 2, day: 29, birth_year: null }]);
    expect(ics).toContain("DTSTART;VALUE=DATE:20000229");
    expect(ics).toContain("RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1");
  });
});
