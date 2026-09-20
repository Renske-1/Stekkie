export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("nl-NL", { dateStyle: "medium" }).format(new Date(date));
}

/** Geeft de huidige maand als "YYYY-MM" string. */
export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

/** Geeft de maandag van de huidige week als "YYYY-MM-DD". */
export function currentWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  return monday.toISOString().slice(0, 10);
}

/** Geeft start- en einddatum (YYYY-MM-DD) van een maand "YYYY-MM". */
export function monthRange(month: string) {
  const [year, monthNum] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNum - 1, 1));
  const end = new Date(Date.UTC(year, monthNum, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

/** Geeft "december '25" voor een datum "YYYY-MM-DD" of "YYYY-MM". */
export function monthYearShort(date: string) {
  const [year, monthNum] = date.split("-").map(Number);
  const label = new Intl.DateTimeFormat("nl-NL", { month: "long" }).format(
    new Date(Date.UTC(year, monthNum - 1, 1)),
  );
  return `${label} '${String(year).slice(2)}`;
}

/** Aantal hele dagen tussen twee datums "YYYY-MM-DD" (kan negatief zijn). */
export function daysBetween(from: string, to: string) {
  const msPerDay = 1000 * 60 * 60 * 24;
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / msPerDay);
}

/**
 * Geeft start- en einddatum (YYYY-MM-DD) van de laatste n×4 weken, tot en met vandaag.
 * Gebruikt vaste blokken van 4 weken i.p.v. kalendermaanden, zodat elke "maand" in het
 * gemiddelde altijd evenveel weken meetelt (kalendermaanden hebben soms maar 3 volle weken).
 */
export function lastNFourWeekPeriodsRange(n: number) {
  const weeks = n * 4;
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - weeks * 7 + 1);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export function monthLabel(month: string) {
  const [year, monthNum] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric" }).format(
    new Date(Date.UTC(year, monthNum - 1, 1)),
  );
}
