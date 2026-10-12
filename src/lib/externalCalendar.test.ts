import { describe, expect, it } from "vitest";
import { isAllowedFeedHost, normalizeFeedUrl, parseExternalCalendar, providerOf } from "./externalCalendar";

const ics = (...events: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//test//NL", ...events.flatMap((e) => e.split("\n")), "END:VCALENDAR"].join("\r\n");

const event = (body: string) => `BEGIN:VEVENT\nDTSTAMP:20261012T080000Z\n${body}\nEND:VEVENT`;

describe("normalizeFeedUrl", () => {
  it("zet webcal om in https en laat bekende aanbieders toe", () => {
    expect(normalizeFeedUrl("webcal://p53-caldav.icloud.com/published/2/abc")).toEqual({
      ok: true,
      url: "https://p53-caldav.icloud.com/published/2/abc",
    });
    expect(normalizeFeedUrl("https://calendar.google.com/calendar/ical/x/private-y/basic.ics").ok).toBe(true);
    expect(normalizeFeedUrl("https://outlook.live.com/owa/calendar/a/b/reachcalendar.ics").ok).toBe(true);
    expect(normalizeFeedUrl("https://kantineportaal-velox-nuland.vercel.app/api/rooster/abc").ok).toBe(true);
    expect(providerOf("https://kantineportaal-velox-nuland.vercel.app/api/rooster/abc")).toBe("Kantineportaal");
  });

  it("weigert andere websites en interne adressen", () => {
    expect(normalizeFeedUrl("https://evil.example/agenda.ics").ok).toBe(false);
    expect(normalizeFeedUrl("https://evil.vercel.app/api/rooster/abc").ok).toBe(false);
    expect(normalizeFeedUrl("https://kantineportaal-velox-nuland.vercel.app.evil.example/x").ok).toBe(false);
    expect(normalizeFeedUrl("https://icloud.com.evil.example/x").ok).toBe(false);
    expect(normalizeFeedUrl("https://localhost/x").ok).toBe(false);
    expect(normalizeFeedUrl("https://169.254.169.254/latest/meta-data").ok).toBe(false);
    expect(normalizeFeedUrl("http://calendar.google.com/x").ok).toBe(false);
    expect(normalizeFeedUrl("https://user:pw@calendar.google.com/x").ok).toBe(false);
    expect(normalizeFeedUrl("niet-een-link").ok).toBe(false);
    expect(normalizeFeedUrl("").ok).toBe(false);
  });

  it("herkent de aanbieder", () => {
    expect(isAllowedFeedHost("p01-caldav.icloud.com")).toBe(true);
    expect(providerOf("https://p01-caldav.icloud.com/x")).toBe("iCloud");
    expect(providerOf("https://calendar.google.com/x")).toBe("Google Agenda");
    expect(providerOf("https://outlook.live.com/x")).toBe("Outlook");
  });
});

describe("parseExternalCalendar", () => {
  const range = ["2026-10-01", "2026-10-31"] as const;

  it("leest een hele dag en een meerdaagse afspraak", () => {
    const text = ics(
      event("UID:a\nDTSTART;VALUE=DATE:20261010\nDTEND;VALUE=DATE:20261011\nSUMMARY:Verjaardag"),
      event("UID:b\nDTSTART;VALUE=DATE:20261024\nDTEND;VALUE=DATE:20261029\nSUMMARY:Vakantie"),
    );
    const result = parseExternalCalendar(text, "Werk", ...range);
    expect(result.filter((o) => o.title === "Verjaardag").map((o) => o.date)).toEqual(["2026-10-10"]);
    expect(result.filter((o) => o.title === "Vakantie").map((o) => o.date)).toEqual([
      "2026-10-24",
      "2026-10-25",
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
    ]);
    expect(result[0]).toMatchObject({ allDay: true, startTime: null, feedName: "Werk" });
  });

  it("zet UTC-tijden om naar Nederlandse tijd (zomertijd +2)", () => {
    const text = ics(event("UID:c\nDTSTART:20261014T123000Z\nDTEND:20261014T133000Z\nSUMMARY:Overleg"));
    const [o] = parseExternalCalendar(text, "Werk", ...range);
    expect(o).toMatchObject({ date: "2026-10-14", startTime: "14:30", endTime: "15:30", allDay: false });
  });

  it("zet UTC-tijden in de winter om (wintertijd +1) en schuift over middernacht", () => {
    const text = ics(event("UID:d\nDTSTART:20261215T233000Z\nDTEND:20261216T003000Z\nSUMMARY:Laat"));
    const result = parseExternalCalendar(text, "Werk", "2026-12-01", "2026-12-31");
    expect(result[0]).toMatchObject({ date: "2026-12-16", startTime: "00:30" });
  });

  it("laat tijden met Nederlandse tijdzone zoals ze zijn", () => {
    const text = ics(event("UID:e\nDTSTART;TZID=Europe/Amsterdam:20261014T090000\nDTEND;TZID=Europe/Amsterdam:20261014T100000\nSUMMARY:Ochtend"));
    const [o] = parseExternalCalendar(text, "Werk", ...range);
    expect(o).toMatchObject({ startTime: "09:00", endTime: "10:00" });
  });

  it("klapt herhalingen uit binnen de periode", () => {
    const text = ics(event("UID:f\nDTSTART:20260105T150000Z\nDTEND:20260105T160000Z\nRRULE:FREQ=WEEKLY\nSUMMARY:Zwemles"));
    const result = parseExternalCalendar(text, "Kind", ...range);
    expect(result.map((o) => o.date)).toEqual(["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"]);
  });

  it("slaat vervallen herhalingen (EXDATE) en geannuleerde afspraken over", () => {
    const text = ics(
      event("UID:g\nDTSTART:20261005T150000Z\nDTEND:20261005T160000Z\nRRULE:FREQ=WEEKLY;COUNT=3\nEXDATE:20261012T150000Z\nSUMMARY:Les"),
      event("UID:h\nDTSTART;VALUE=DATE:20261020\nDTEND;VALUE=DATE:20261021\nSTATUS:CANCELLED\nSUMMARY:Afgezegd"),
    );
    const result = parseExternalCalendar(text, "X", ...range);
    expect(result.filter((o) => o.title === "Les").map((o) => o.date)).toEqual(["2026-10-05", "2026-10-19"]);
    expect(result.some((o) => o.title === "Afgezegd")).toBe(false);
  });

  it("verwerkt een verplaatste herhaling", () => {
    const text = ics(
      event("UID:i\nDTSTART:20261005T150000Z\nDTEND:20261005T160000Z\nRRULE:FREQ=WEEKLY;COUNT=2\nSUMMARY:Les"),
      event("UID:i\nRECURRENCE-ID:20261012T150000Z\nDTSTART:20261013T150000Z\nDTEND:20261013T160000Z\nSUMMARY:Les (verplaatst)"),
    );
    const result = parseExternalCalendar(text, "X", ...range);
    expect(result.map((o) => `${o.date} ${o.title}`)).toEqual(["2026-10-05 Les", "2026-10-13 Les (verplaatst)"]);
  });

  it("geeft een afspraak buiten de periode niet terug", () => {
    const text = ics(event("UID:j\nDTSTART;VALUE=DATE:20270101\nDTEND;VALUE=DATE:20270102\nSUMMARY:Later"));
    expect(parseExternalCalendar(text, "X", ...range)).toEqual([]);
  });

  it("geeft een fout bij een bestand dat geen agenda is", () => {
    expect(() => parseExternalCalendar("<html>geen agenda</html>", "X", ...range)).toThrow();
  });
});

describe("tijdzones met VTIMEZONE", () => {
  it("rekent een andere tijdzone om naar Nederlandse tijd", () => {
    const text = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//test//NL",
      "BEGIN:VTIMEZONE",
      "TZID:America/New_York",
      "BEGIN:STANDARD",
      "DTSTART:19701101T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
      "TZOFFSETFROM:-0400",
      "TZOFFSETTO:-0500",
      "TZNAME:EST",
      "END:STANDARD",
      "BEGIN:DAYLIGHT",
      "DTSTART:19700308T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
      "TZOFFSETFROM:-0500",
      "TZOFFSETTO:-0400",
      "TZNAME:EDT",
      "END:DAYLIGHT",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      "UID:ny",
      "DTSTAMP:20261012T080000Z",
      "DTSTART;TZID=America/New_York:20261014T090000",
      "DTEND;TZID=America/New_York:20261014T100000",
      "SUMMARY:Call New York",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const [o] = parseExternalCalendar(text, "Werk", "2026-10-01", "2026-10-31");
    // 09:00 in New York (UTC-4) = 13:00 UTC = 15:00 in Nederland (UTC+2).
    expect(o).toMatchObject({ date: "2026-10-14", startTime: "15:00", endTime: "16:00" });
  });
});
