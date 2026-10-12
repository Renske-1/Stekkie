import { addDays, daysBetween } from "./format";

export type Repeat = "geen" | "wekelijks" | "maandelijks" | "jaarlijks";
export type ForWhom = "samen" | "person1" | "person2";

export type AgendaEvent = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  end_date: string | null;
  all_day: boolean;
  start_time: string | null; // HH:MM of HH:MM:SS
  end_time: string | null;
  for_whom: ForWhom;
  repeat: Repeat;
  repeat_until: string | null;
  note: string | null;
  kids_can_see?: boolean;
};

/** Eén dag waarop een afspraak plaatsvindt (een meerdaagse of terugkerende afspraak levert meerdere op). */
export type Occurrence = { event: AgendaEvent; date: string };

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Zelfde dag in een andere maand/jaar; bestaat die dag niet (31 februari), dan de laatste dag van die maand. */
function sameDayIn(date: string, year: number, month: number) {
  const day = Number(date.slice(8, 10));
  const clamped = Math.min(day, daysInMonth(year, month));
  return `${year}-${String(month).padStart(2, "0")}-${String(clamped).padStart(2, "0")}`;
}

/** Alle startdatums van een afspraak tot en met `until`, vanaf het eerste moment dat nog meetelt voor `from`. */
function startDates(event: AgendaEvent, from: string, until: string, spanDays: number): string[] {
  const last = event.repeat_until && event.repeat_until < until ? event.repeat_until : until;
  const earliest = addDays(from, -spanDays);
  const dates: string[] = [];

  if (event.repeat === "geen") {
    if (event.date <= last) dates.push(event.date);
    return dates;
  }

  if (event.repeat === "wekelijks") {
    const skip = event.date >= earliest ? 0 : Math.floor(daysBetween(event.date, earliest) / 7);
    for (let d = addDays(event.date, skip * 7); d <= last; d = addDays(d, 7)) dates.push(d);
    return dates;
  }

  const startYear = Number(event.date.slice(0, 4));
  const startMonth = Number(event.date.slice(5, 7));
  const lastYear = Number(last.slice(0, 4));
  const lastMonth = Number(last.slice(5, 7));

  if (event.repeat === "maandelijks") {
    for (let y = startYear, m = startMonth; y < lastYear || (y === lastYear && m <= lastMonth); m === 12 ? ((m = 1), y++) : m++) {
      const d = sameDayIn(event.date, y, m);
      if (d >= event.date && d <= last) dates.push(d);
    }
    return dates;
  }

  const eventMonth = startMonth;
  for (let y = startYear; y <= lastYear; y++) {
    const d = sameDayIn(event.date, y, eventMonth);
    if (d >= event.date && d <= last) dates.push(d);
  }
  return dates;
}

/** Alle dagen binnen [start, end] waarop afspraken plaatsvinden, op volgorde van dag en tijd. */
export function occurrencesBetween(events: AgendaEvent[], start: string, end: string): Occurrence[] {
  const result: Occurrence[] = [];
  for (const event of events) {
    const spanDays = event.end_date ? daysBetween(event.date, event.end_date) : 0;
    for (const first of startDates(event, start, end, spanDays)) {
      for (let i = 0; i <= spanDays; i++) {
        const date = addDays(first, i);
        if (date >= start && date <= end) result.push({ event, date });
      }
    }
  }
  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      Number(b.event.all_day) - Number(a.event.all_day) ||
      (a.event.start_time ?? "").localeCompare(b.event.start_time ?? "") ||
      a.event.title.localeCompare(b.event.title),
  );
}

/** "14:30" uit "14:30:00". */
export function shortTime(time: string | null) {
  return time ? time.slice(0, 5) : "";
}

export function timeLabel(event: AgendaEvent) {
  if (event.all_day || !event.start_time) return "Hele dag";
  const start = shortTime(event.start_time);
  return event.end_time ? `${start} – ${shortTime(event.end_time)}` : start;
}

export const REPEAT_LABEL: Record<Repeat, string> = {
  geen: "Eenmalig",
  wekelijks: "Elke week",
  maandelijks: "Elke maand",
  jaarlijks: "Elk jaar",
};

/** De weken (maandag eerst) die in de maandweergave van "YYYY-MM" staan, inclusief dagen van de buurmaanden. */
export function monthGridRange(month: string) {
  const first = `${month}-01`;
  const [year, monthNum] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  const firstWeekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const weeks = Math.ceil((firstWeekday + last) / 7);
  const gridStart = addDays(first, -firstWeekday);
  return { gridStart, gridEnd: addDays(gridStart, weeks * 7 - 1), weeks, firstWeekday };
}
