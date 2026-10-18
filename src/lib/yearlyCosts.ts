import { averageMonthly, isSeasonal, monthsLabel } from "./budget";

export type YearlyItemInput = {
  id: string;
  name: string;
  section_id: string;
  amount: number | string;
  frequency: string;
  months?: number[] | null;
  is_estimate?: boolean;
};

export type YearlyCost = {
  id: string;
  name: string;
  amount: number;
  /** Wanneer het wordt betaald: de maanden, of "elk kwartaal" / "jaarlijks" als de maand niet vastligt. */
  when: string;
  /** Wat je gemiddeld per maand opzij moet zetten. */
  perMonth: number;
  /** Over hoeveel maanden het aan de beurt is (0 = deze maand); null als de maand niet vastligt. */
  monthsAway: number | null;
};

/**
 * Kosten die niet elke maand komen (kwartaal, jaar, of alleen in gekozen maanden), met wat je per maand opzij moet
 * zetten om ze te kunnen betalen. Schattingen en sparen tellen niet mee.
 */
export function yearlyCosts(
  items: YearlyItemInput[],
  sections: Record<string, { type: string; role?: string | null }>,
  currentMonthNumber: number,
): { entries: YearlyCost[]; reservePerMonth: number } {
  const entries: YearlyCost[] = [];

  for (const item of items) {
    const section = sections[item.section_id];
    if (item.is_estimate || !section || section.type !== "uitgaven" || section.role === "sparen") continue;

    const seasonal = isSeasonal(item);
    // Met vaste maanden telt alleen die lijst (staan alle twaalf maanden erin, dan is het gewoon maandelijks).
    if (seasonal ? item.months!.length >= 12 : item.frequency !== "kwartaal" && item.frequency !== "jaar") continue;

    const monthsAway = seasonal ? Math.min(...item.months!.map((m) => (m - currentMonthNumber + 12) % 12)) : null;
    entries.push({
      id: item.id,
      name: item.name,
      amount: Number(item.amount),
      when: seasonal ? monthsLabel(item.months!) : item.frequency === "kwartaal" ? "elk kwartaal" : "jaarlijks",
      perMonth: averageMonthly({ amount: item.amount, frequency: item.frequency, months: item.months ?? null }),
      monthsAway,
    });
  }

  entries.sort((a, b) => (a.monthsAway ?? 99) - (b.monthsAway ?? 99) || a.name.localeCompare(b.name));
  return { entries, reservePerMonth: entries.reduce((sum, e) => sum + e.perMonth, 0) };
}
