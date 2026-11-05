import { daysBetween } from "./format";

export type MeterKind = "stroom" | "gas" | "water";

export const METER_KINDS: Record<MeterKind, { label: string; unit: string }> = {
  stroom: { label: "Stroom", unit: "kWh" },
  gas: { label: "Gas", unit: "m³" },
  water: { label: "Water", unit: "m³" },
};

export type Reading = { date: string; reading: number };
export type Segment = { from: string; to: string; days: number; used: number; perDay: number };

/** Het verbruik tussen elke twee opeenvolgende meterstanden. */
export function usageSegments(readings: Reading[]): Segment[] {
  const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date));
  const segments: Segment[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const days = daysBetween(sorted[i - 1].date, sorted[i].date);
    const used = Number(sorted[i].reading) - Number(sorted[i - 1].reading);
    if (days <= 0 || used < 0) continue;
    segments.push({ from: sorted[i - 1].date, to: sorted[i].date, days, used, perDay: used / days });
  }
  return segments;
}

const MIN_DAYS = 14;
const MAX_SEGMENTS = 6;

/**
 * Het verwachte verbruik over een heel jaar, uit de laatste metingen. Null als er nog te weinig dagen gemeten zijn om
 * dat betrouwbaar te zeggen. Seizoenen tellen mee: in de winter ligt het gasverbruik hoger, dus meet je een jaar lang
 * dan klopt het beter.
 */
export function yearlyForecast(segments: Segment[]): number | null {
  const recent = segments.slice(-MAX_SEGMENTS);
  const days = recent.reduce((sum, s) => sum + s.days, 0);
  if (days < MIN_DAYS) return null;
  return (recent.reduce((sum, s) => sum + s.used, 0) / days) * 365;
}

/** Klopt een nieuwe meterstand met de stand ervoor en erna? Een meter loopt alleen op. Geeft een melding of null. */
export function checkReading(
  reading: number,
  date: string,
  existing: Reading[],
): string | null {
  const before = existing.filter((r) => r.date < date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const after = existing.filter((r) => r.date > date).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (before && reading < Number(before.reading)) return "Deze stand is lager dan de stand van een eerdere datum. Een meter loopt alleen op; controleer het getal.";
  if (after && reading > Number(after.reading)) return "Deze stand is hoger dan de stand van een latere datum. Controleer het getal of de datum.";
  return null;
}
