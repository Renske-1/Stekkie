export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("nl-NL", { dateStyle: "medium" }).format(new Date(date));
}

/**
 * Vandaag als "YYYY-MM-DD" in Nederlandse tijd. Met toISOString() (UTC) liep "vandaag" tussen
 * middernacht en 01:00/02:00 een dag achter, en gaf de server een andere datum dan de browser.
 */
export function todayISO() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

/** Telt dagen (ook negatief) op bij een datum "YYYY-MM-DD". */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Geeft de huidige maand als "YYYY-MM" string. */
export function currentMonth() {
  return todayISO().slice(0, 7);
}

/** Geeft de maandag van de huidige week als "YYYY-MM-DD". */
export function currentWeekStart() {
  const today = todayISO();
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, day === 0 ? -6 : 1 - day);
}

/** Geeft start- en einddatum (YYYY-MM-DD) van een maand "YYYY-MM". */
export function monthRange(month: string) {
  const [year, monthNum] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNum - 1, 1));
  const end = new Date(Date.UTC(year, monthNum, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Geeft "December '25" voor een datum "YYYY-MM-DD" of "YYYY-MM". */
export function monthYearShort(date: string) {
  const [year, monthNum] = date.split("-").map(Number);
  const label = new Intl.DateTimeFormat("nl-NL", { month: "long" }).format(
    new Date(Date.UTC(year, monthNum - 1, 1)),
  );
  return `${capitalize(label)} '${String(year).slice(2)}`;
}

/** Aantal hele dagen tussen twee datums "YYYY-MM-DD" (kan negatief zijn). */
export function daysBetween(from: string, to: string) {
  const msPerDay = 1000 * 60 * 60 * 24;
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / msPerDay);
}

/** Telt maanden op bij "YYYY-MM" (ook negatief). */
export function shiftMonth(month: string, delta: number) {
  const [year, monthNum] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, monthNum - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/** "Oktober 2026": de vaste schrijfwijze van een maand als titel, overal hetzelfde. */
export function monthTitle(month: string) {
  return capitalize(monthLabel(month));
}

export function monthLabel(month: string) {
  const [year, monthNum] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric" }).format(
    new Date(Date.UTC(year, monthNum - 1, 1)),
  );
}
