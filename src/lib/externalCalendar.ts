import ICAL from "ical.js";
import { addDays } from "./format";

export type ExternalOccurrence = {
  key: string;
  date: string; // YYYY-MM-DD
  title: string;
  allDay: boolean;
  startTime: string | null; // HH:MM
  endTime: string | null;
  feedName: string;
  /** Waar je dit item kunt bekijken of aanpassen (bv. Verjaardagen). */
  href?: string;
};

// ---------------------------------------------------------------------------------------------
// Welke adressen mogen we ophalen? Alleen de grote agenda-aanbieders: de server haalt de link zelf
// op, dus een willekeurig adres zou misbruikt kunnen worden om andere (interne) adressen aan te roepen.
// ---------------------------------------------------------------------------------------------

// Het rooster van het kantineportaal is een eigen app van het huishouden: alleen die ene host.
const ALLOWED_HOSTS = [
  "icloud.com",
  "calendar.google.com",
  "outlook.live.com",
  "outlook.office365.com",
  "outlook.office.com",
  "kantineportaal-velox-nuland.vercel.app",
];

export function isAllowedFeedHost(hostname: string) {
  const host = hostname.toLowerCase();
  return ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export function providerOf(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.endsWith("icloud.com")) return "iCloud";
    if (host === "kantineportaal-velox-nuland.vercel.app") return "Kantineportaal";
    if (host.endsWith("google.com")) return "Google Agenda";
    if (host.includes("outlook") || host.endsWith("office365.com") || host.endsWith("office.com")) return "Outlook";
  } catch {
    // genegeerd
  }
  return "Agenda";
}

export type FeedUrlResult = { ok: true; url: string } | { ok: false; reason: string };

/** Zet webcal:// om in https:// en controleert dat het adres van een bekende aanbieder is. */
export function normalizeFeedUrl(raw: string): FeedUrlResult {
  const value = raw.trim().replace(/^webcals?:\/\//i, "https://");
  if (!value) return { ok: false, reason: "Plak de agenda-link." };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "Dit is geen geldige link." };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "De link moet met https:// of webcal:// beginnen." };
  if (url.username || url.password || url.port) return { ok: false, reason: "Deze link wordt niet ondersteund." };
  if (!isAllowedFeedHost(url.hostname)) {
    return {
      ok: false,
      reason: "Alleen links van iCloud, Google Agenda, Outlook en het kantineportaal worden ondersteund.",
    };
  }
  return { ok: true, url: url.toString() };
}

// ---------------------------------------------------------------------------------------------
// Een .ics-bestand omzetten naar dagen met afspraken
// ---------------------------------------------------------------------------------------------

const MAX_ITERATIONS = 3000;
const pad = (n: number) => String(n).padStart(2, "0");

const localFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Amsterdam",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Datum en tijd in Nederlandse tijd. Hele dagen en "zwevende" tijden (zonder tijdzone) blijven zoals ze zijn. */
function toLocal(time: ICAL.Time): { date: string; time: string | null } {
  const date = `${time.year}-${pad(time.month)}-${pad(time.day)}`;
  if (time.isDate) return { date, time: null };
  const floating = !time.zone || time.zone.tzid === "floating";
  if (floating) return { date, time: `${pad(time.hour)}:${pad(time.minute)}` };
  const [d, t] = localFormat.format(time.toJSDate()).split(" ");
  return { date: d, time: t };
}

/**
 * Leest een .ics-bestand en geeft de dagen waarop afspraken vallen binnen [rangeStart, rangeEnd]. Herhalingen
 * worden uitgeklapt, uitzonderingen (verplaatst of vervallen) en geannuleerde afspraken worden meegenomen.
 */
export function parseExternalCalendar(ics: string, feedName: string, rangeStart: string, rangeEnd: string): ExternalOccurrence[] {
  const root = new ICAL.Component(ICAL.parse(ics));

  for (const zone of root.getAllSubcomponents("vtimezone")) {
    const tz = new ICAL.Timezone(zone);
    ICAL.TimezoneService.register(tz);
  }

  const mains = new Map<string, ICAL.Event>();
  const exceptions: ICAL.Event[] = [];
  for (const vevent of root.getAllSubcomponents("vevent")) {
    if (String(vevent.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED") continue;
    const event = new ICAL.Event(vevent);
    if (!event.startDate) continue;
    if (event.isRecurrenceException()) exceptions.push(event);
    else mains.set(event.uid, event);
  }
  for (const exception of exceptions) mains.get(exception.uid)?.relateException(exception);

  const result: ExternalOccurrence[] = [];

  const push = (uid: string, title: string, start: ICAL.Time, end: ICAL.Time | null) => {
    const from = toLocal(start);
    const allDay = start.isDate;
    let until = from;
    if (end) {
      until = toLocal(end);
      // Een einde op "00:00" of een hele-dag-einde is exclusief: de dag erna telt niet meer mee.
      const exclusive = allDay || until.time === "00:00";
      if (exclusive && until.date > from.date) until = { date: addDays(until.date, -1), time: until.time };
    }
    const endDate = until.date < from.date ? from.date : until.date;
    for (let date = from.date; date <= endDate; date = addDays(date, 1)) {
      if (date < rangeStart || date > rangeEnd) continue;
      result.push({
        key: `${uid}-${date}-${from.time ?? "dag"}`,
        date,
        title: title || "(zonder naam)",
        allDay,
        startTime: allDay ? null : (from.time ?? null),
        endTime: allDay || date !== endDate ? null : (until.time ?? null),
        feedName,
      });
    }
  };

  for (const event of mains.values()) {
    const title = event.summary ?? "";
    if (!event.isRecurring()) {
      push(event.uid, title, event.startDate, event.endDate ?? null);
      continue;
    }
    const iterator = event.iterator();
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const next = iterator.next();
      if (!next) break;
      if (toLocal(next).date > rangeEnd) break;
      const details = event.getOccurrenceDetails(next);
      push(event.uid, details.item.summary ?? title, details.startDate, details.endDate ?? null);
    }
  }

  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      Number(b.allDay) - Number(a.allDay) ||
      (a.startTime ?? "").localeCompare(b.startTime ?? "") ||
      a.title.localeCompare(b.title),
  );
}
