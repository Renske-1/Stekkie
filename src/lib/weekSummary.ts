import { formatCurrency } from "./format";

export type WeekCounts = { events: number; payments: number; paymentTotal: number; meals: number; tasks: number };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "a, b en c" */
function list(parts: string[]) {
  return parts.length <= 1 ? parts.join("") : `${parts.slice(0, -1).join(", ")} en ${parts[parts.length - 1]}`;
}

/** De zin voor het weekoverzicht van zondagochtend, of null als er de komende week niets te melden is. */
export function weekSummaryMessage(c: WeekCounts): string | null {
  const parts: string[] = [];
  if (c.events > 0) parts.push(plural(c.events, "afspraak", "afspraken"));
  if (c.payments > 0) parts.push(`${plural(c.payments, "vaste last", "vaste lasten")} (${formatCurrency(c.paymentTotal)})`);
  if (c.meals > 0) parts.push(`${plural(c.meals, "maaltijd", "maaltijden")} gepland`);
  if (c.tasks > 0) parts.push(plural(c.tasks, "taak", "taken"));
  return parts.length === 0 ? null : `Je week: ${list(parts)}`;
}
