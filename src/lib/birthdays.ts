import { daysBetween } from "./format";

export type Birthday = {
  id: string;
  name: string;
  month: number;
  day: number;
  birth_year: number | null;
  gift_budget: number | null;
  gift_idea: string | null;
};

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const pad = (n: number) => String(n).padStart(2, "0");

/** Bestaat deze dag in deze maand (29 februari telt)? */
export function validDayInMonth(month: number, day: number) {
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return false;
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day <= max;
}

/** De eerstvolgende verjaardag op of na vandaag. Wie op 29 februari jarig is, viert het in andere jaren op 28 februari. */
export function nextBirthday(month: number, day: number, today: string): { date: string; daysUntil: number; year: number } {
  const thisYear = Number(today.slice(0, 4));
  const on = (year: number) => `${year}-${pad(month)}-${pad(month === 2 && day === 29 && !isLeap(year) ? 28 : day)}`;
  const date = on(thisYear) >= today ? on(thisYear) : on(thisYear + 1);
  return { date, daysUntil: daysBetween(today, date), year: Number(date.slice(0, 4)) };
}

/** Hoe oud iemand wordt op de komende verjaardag, als het geboortejaar bekend is. */
export const turningAge = (birthYear: number | null, upcomingYear: number) => (birthYear ? upcomingYear - birthYear : null);

/** De verjaardagen met hun eerstvolgende datum, de dichtstbijzijnde eerst. */
export function upcomingBirthdays<T extends Birthday>(list: T[], today: string) {
  return list
    .map((b) => {
      const next = nextBirthday(b.month, b.day, today);
      return { ...b, next: next.date, daysUntil: next.daysUntil, turning: turningAge(b.birth_year, next.year) };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name));
}

const money = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

/** Herinneringen: twee weken van tevoren (zodat je nog een cadeau kunt regelen) en op de dag zelf. */
export function birthdayReminders(list: Birthday[], today: string): { id: string; message: string; href: string }[] {
  const reminders: { id: string; message: string; href: string }[] = [];
  for (const b of upcomingBirthdays(list, today)) {
    const age = b.turning ? ` (wordt ${b.turning})` : "";
    if (b.daysUntil === 0) {
      reminders.push({ id: `verjaardag-${b.id}-${b.next}-0`, message: `${b.name} is vandaag jarig${age}`, href: "/dashboard/verjaardagen" });
    } else if (b.daysUntil <= 14) {
      const budget = b.gift_budget ? `, cadeaubudget ${money.format(b.gift_budget)}` : "";
      reminders.push({
        id: `verjaardag-${b.id}-${b.next}-14`,
        message: `${b.name} is over ${b.daysUntil} ${b.daysUntil === 1 ? "dag" : "dagen"} jarig${age}${budget}`,
        href: "/dashboard/verjaardagen",
      });
    }
  }
  return reminders;
}

/** Een verjaardag als (alleen-lezen) item in de Agenda. */
export type BirthdayOccurrence = {
  key: string;
  date: string;
  title: string;
  allDay: true;
  startTime: null;
  endTime: null;
  feedName: string;
  href: string;
};

/** De datum van iemands verjaardag in een bepaald jaar (29 februari wordt 28 februari in een gewoon jaar). */
export function birthdayInYear(month: number, day: number, year: number) {
  return `${year}-${pad(month)}-${pad(month === 2 && day === 29 && !isLeap(year) ? 28 : day)}`;
}

/** Alle verjaardagen tussen start en end (YYYY-MM-DD), voor in de Agenda. Elk jaar terugkerend. */
export function birthdayOccurrences(list: Birthday[], start: string, end: string): BirthdayOccurrence[] {
  const result: BirthdayOccurrence[] = [];
  const firstYear = Number(start.slice(0, 4));
  const lastYear = Number(end.slice(0, 4));
  for (const b of list) {
    if (!validDayInMonth(b.month, b.day)) continue;
    for (let year = firstYear; year <= lastYear; year++) {
      const date = birthdayInYear(b.month, b.day, year);
      if (date < start || date > end) continue;
      const age = turningAge(b.birth_year, year);
      result.push({
        key: `verjaardag-${b.id}-${year}`,
        date,
        title: `🎂 ${b.name} jarig${age && age > 0 ? ` (wordt ${age})` : ""}`,
        allDay: true,
        startTime: null,
        endTime: null,
        feedName: "Verjaardagen",
        href: "/dashboard/verjaardagen",
      });
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
