import { occurrencesBetween, shortTime, type AgendaEvent } from "./agenda";
import { addDays } from "./format";
import { nextBirthday } from "./kids";

export type KidAgendaItem = {
  key: string;
  date: string;
  title: string;
  time: string; // "Hele dag" of "14:30" / "14:30 – 15:30"
  source: "gezin" | "ik" | "verjaardag";
  /** Id van een eigen afspraak, zodat het kind die kan verwijderen. */
  eventId?: string;
};

type KidEventLike = {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  all_day: boolean;
  start_time: string | null;
  end_time: string | null;
};

type BirthdayLike = { id: string; name: string; birth_month: number; birth_day: number; birth_year: number | null };

function timeText(e: { all_day: boolean; start_time: string | null; end_time: string | null }) {
  if (e.all_day || !e.start_time) return "Hele dag";
  const start = shortTime(e.start_time);
  return e.end_time ? `${start} – ${shortTime(e.end_time)}` : start;
}

/**
 * De agenda van een kind voor een periode: gedeelde afspraken van het gezin, eigen afspraken en verjaardagen,
 * op volgorde van dag. Een meerdaagse afspraak telt op elke dag mee.
 */
export function kidAgendaItems(input: {
  familyEvents: AgendaEvent[];
  kidEvents: KidEventLike[];
  birthdays: BirthdayLike[];
  from: string;
  to: string;
}): KidAgendaItem[] {
  const { familyEvents, kidEvents, birthdays, from, to } = input;
  const items: KidAgendaItem[] = [];

  for (const o of occurrencesBetween(familyEvents, from, to)) {
    items.push({ key: `g-${o.event.id}-${o.date}`, date: o.date, title: o.event.title, time: timeText(o.event), source: "gezin" });
  }

  for (const e of kidEvents) {
    const last = e.end_date ?? e.date;
    for (let d = e.date < from ? from : e.date; d <= last && d <= to; d = addDays(d, 1)) {
      items.push({ key: `k-${e.id}-${d}`, date: d, title: e.title, time: timeText(e), source: "ik", eventId: e.id });
    }
  }

  for (const b of birthdays) {
    const next = nextBirthday({ month: b.birth_month, day: b.birth_day, year: b.birth_year }, from);
    if (next.date <= to) {
      items.push({
        key: `b-${b.id}-${next.date}`,
        date: next.date,
        title: next.turning ? `${b.name} wordt ${next.turning}` : `${b.name} is jarig`,
        time: "Hele dag",
        source: "verjaardag",
      });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
}
