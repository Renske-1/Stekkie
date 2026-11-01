import { dayInPeriod, daysInPeriod, periodLabelFor } from "./period";

export type Allowance = {
  /** Wat je per dag nog kunt uitgeven om binnen je begroting te blijven. */
  perDay: number;
  /** Aantal dagen tot en met de laatste dag van de periode, vandaag meegeteld. */
  daysLeft: number;
};

/**
 * Wat je per dag nog kunt uitgeven van wat er deze periode over is. Null als er niets te verdelen is: geen begroting,
 * niets meer over, of de periode is al voorbij.
 */
export function dailyAllowance(remaining: number, today: string, periodLabel: string, startDay: number): Allowance | null {
  if (!(remaining > 0.004) || periodLabelFor(today, startDay) !== periodLabel) return null;
  const daysLeft = daysInPeriod(periodLabel, startDay) - dayInPeriod(today, startDay) + 1;
  if (daysLeft < 1) return null;
  return { perDay: remaining / daysLeft, daysLeft };
}
