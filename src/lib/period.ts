import { addDays, daysBetween, monthTitle, shiftMonth } from "./format";

/**
 * Een "maand" in Stekkie kan op een andere dag beginnen dan de 1e, bijvoorbeeld op de dag dat je inkomen binnenkomt.
 * Een periode heet naar de maand waarin ze begint: met startdag 20 loopt "oktober" van 20 oktober tot en met 19 november.
 * Met startdag 1 is alles gewoon een kalendermaand.
 */
export const DEFAULT_START_DAY = 1;
export const MAX_START_DAY = 28;

/** Een geldige startdag (1 t/m 28; hoger past niet in elke maand), anders 1. */
export function clampStartDay(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_START_DAY ? n : DEFAULT_START_DAY;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Eerste en laatste dag van een periode, "YYYY-MM-DD". Het label is de maand waarin de periode begint ("YYYY-MM"). */
export function periodRange(label: string, startDay: number) {
  const day = clampStartDay(startDay);
  const start = `${label}-${pad(day)}`;
  const end = addDays(`${shiftMonth(label, 1)}-${pad(day)}`, -1);
  return { start, end };
}

/** Bij welke periode een datum hoort, als label "YYYY-MM". */
export function periodLabelFor(date: string, startDay: number) {
  const label = date.slice(0, 7);
  return Number(date.slice(8, 10)) < clampStartDay(startDay) ? shiftMonth(label, -1) : label;
}

/** De periode waar vandaag in valt. */
export const currentPeriod = (today: string, startDay: number) => periodLabelFor(today, startDay);

/** Hoeveel dagen de periode duurt. */
export function daysInPeriod(label: string, startDay: number) {
  const { start, end } = periodRange(label, startDay);
  return daysBetween(start, end) + 1;
}

/** De hoeveelste dag van de periode het is (1 = de eerste dag). */
export function dayInPeriod(date: string, startDay: number) {
  const { start } = periodRange(periodLabelFor(date, startDay), startDay);
  return daysBetween(start, date) + 1;
}

const shortFormat = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (date: string) => shortFormat.format(new Date(`${date}T00:00:00Z`)).replace(".", "");

/** "20 okt t/m 19 nov", of null bij een gewone kalendermaand (dan is er niets extra's te zeggen). */
export function periodText(label: string, startDay: number): string | null {
  if (clampStartDay(startDay) === 1) return null;
  const { start, end } = periodRange(label, startDay);
  return `${short(start)} t/m ${short(end)}`;
}

/** De titel van een periode: "Oktober 2026" bij een kalendermaand, anders "20 okt t/m 19 nov". */
export function periodTitle(label: string, startDay: number) {
  return periodText(label, startDay) ?? monthTitle(label);
}
