import { daysBetween } from "./format";

export type GoalPlan = {
  /** Wat er nog nodig is om het doelbedrag te halen (0 als het gehaald is). */
  remaining: number;
  reached: boolean;
  /** De streefdatum is voorbij en het doel is niet gehaald. */
  overdue: boolean;
  /** Aantal maanden tot de streefdatum (minstens 1); null zonder streefdatum. */
  months: number | null;
  /** Wat je per maand opzij moet zetten om op tijd te zijn; null zonder streefdatum of als het niet meer past. */
  perMonth: number | null;
};

const DAYS_PER_MONTH = 30.4375;

/** Wat een spaarpotje met een doelbedrag nog nodig heeft, en per maand als er een streefdatum is. Null zonder doelbedrag. */
export function bucketPlan(target: number | null, balance: number, targetDate: string | null, today: string): GoalPlan | null {
  if (target === null || !(target > 0)) return null;
  const remaining = Math.max(0, target - balance);
  if (remaining === 0) return { remaining: 0, reached: true, overdue: false, months: null, perMonth: null };
  if (!targetDate) return { remaining, reached: false, overdue: false, months: null, perMonth: null };

  const days = daysBetween(today, targetDate);
  if (days < 0) return { remaining, reached: false, overdue: true, months: null, perMonth: null };
  const months = Math.max(1, Math.ceil(days / DAYS_PER_MONTH));
  return { remaining, reached: false, overdue: false, months, perMonth: remaining / months };
}
