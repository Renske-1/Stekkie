import { addDays } from "./format";
import type { AgendaEvent } from "./agenda";

const CRLF = "\r\n";

/** Tekstwaarden in iCalendar: backslash, puntkomma, komma en regeleinden krijgen een backslash. */
export function escapeText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Regels mogen maximaal 75 bytes lang zijn; langere regels worden gevouwen met een spatie aan het begin van de volgende. */
export function foldLine(line: string) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74; // vervolgregels beginnen met een spatie
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join(CRLF + " ");
}

const compactDate = (date: string) => date.replace(/-/g, "");
const compactTime = (time: string) => time.slice(0, 5).replace(":", "") + "00";

function utcStamp(now: Date) {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

const FREQ: Record<string, string> = { wekelijks: "WEEKLY", maandelijks: "MONTHLY", jaarlijks: "YEARLY" };

export type IcsNames = { person1: string; person2: string };

function whomLabel(event: AgendaEvent, names: IcsNames) {
  return event.for_whom === "samen" ? "Samen" : names[event.for_whom];
}

function eventLines(event: AgendaEvent, names: IcsNames, now: Date) {
  const lines = ["BEGIN:VEVENT", `UID:${event.id}@onsstekkie.vercel.app`, `DTSTAMP:${utcStamp(now)}`];

  if (event.all_day || !event.start_time) {
    // Bij hele dagen is DTEND de dag erna (exclusief).
    lines.push(`DTSTART;VALUE=DATE:${compactDate(event.date)}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(addDays(event.end_date ?? event.date, 1))}`);
  } else {
    lines.push(`DTSTART:${compactDate(event.date)}T${compactTime(event.start_time)}`);
    if (event.end_time) {
      lines.push(`DTEND:${compactDate(event.end_date ?? event.date)}T${compactTime(event.end_time)}`);
    } else {
      // Zonder eindtijd een uur, anders is de afspraak onzichtbaar klein in de agenda.
      const [h, m] = event.start_time.slice(0, 5).split(":").map(Number);
      const total = h * 60 + m + 60;
      const endDate = total >= 24 * 60 ? addDays(event.date, 1) : event.date;
      const endTotal = total % (24 * 60);
      const hh = String(Math.floor(endTotal / 60)).padStart(2, "0");
      const mm = String(endTotal % 60).padStart(2, "0");
      lines.push(`DTEND:${compactDate(endDate)}T${hh}${mm}00`);
    }
  }

  const freq = FREQ[event.repeat];
  if (freq) {
    let rule = `RRULE:FREQ=${freq}`;
    if (event.repeat_until) {
      const allDay = event.all_day || !event.start_time;
      rule += `;UNTIL=${compactDate(event.repeat_until)}${allDay ? "" : "T235959"}`;
    }
    lines.push(rule);
  }

  lines.push(`SUMMARY:${escapeText(event.title)}`);
  const description = [`Voor: ${whomLabel(event, names)}`, event.note].filter(Boolean).join("\n");
  lines.push(`DESCRIPTION:${escapeText(description)}`);
  lines.push("END:VEVENT");
  return lines;
}

/** Een verjaardag als jaarlijks terugkerend item van een hele dag. */
export type IcsBirthday = { id: string; name: string; month: number; day: number; birth_year: number | null };

function birthdayLines(b: IcsBirthday, now: Date) {
  // Begin in het geboortejaar (of 2000, een schrikkeljaar, zodat 29 februari altijd bestaat).
  const year = b.birth_year && b.birth_year > 1800 ? b.birth_year : 2000;
  const pad = (n: number) => String(n).padStart(2, "0");
  const leapDay = b.month === 2 && b.day === 29;
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const start = `${year}-${pad(b.month)}-${pad(leapDay && !isLeap ? 28 : b.day)}`;
  return [
    "BEGIN:VEVENT",
    `UID:verjaardag-${b.id}@onsstekkie.vercel.app`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;VALUE=DATE:${compactDate(start)}`,
    `DTEND;VALUE=DATE:${compactDate(addDays(start, 1))}`,
    // 29 februari: in een gewoon jaar op de laatste dag van februari.
    leapDay ? "RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "RRULE:FREQ=YEARLY",
    `SUMMARY:${escapeText(`🎂 ${b.name} jarig`)}`,
    `DESCRIPTION:${escapeText(b.birth_year ? `Geboren in ${b.birth_year}` : "Verjaardag")}`,
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
  ];
}

/** Bouwt de agenda als iCalendar-bestand (.ics) voor abonnementen in iCloud, Google Agenda of Outlook. */
export function buildIcs(events: AgendaEvent[], names: IcsNames, now = new Date(), birthdays: IcsBirthday[] = []) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Stekkie//Agenda//NL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Stekkie",
    "X-WR-TIMEZONE:Europe/Amsterdam",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events.flatMap((event) => eventLines(event, names, now)),
    ...birthdays.flatMap((b) => birthdayLines(b, now)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}
