import { todayISO } from "./format";

/** Geeft de eerstvolgende onderhoudsdatum ("YYYY-MM-DD"). Nog nooit gedaan = vandaag (nu aan de beurt). */
export function nextMaintenanceDue(lastDone: string | null, frequencyMonths: number): string {
  if (!lastDone) return todayISO();
  const [year, month, day] = lastDone.split("-").map(Number);
  const due = new Date(Date.UTC(year, month - 1 + frequencyMonths, day));
  return due.toISOString().slice(0, 10);
}
