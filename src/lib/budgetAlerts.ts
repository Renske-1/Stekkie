import type { BudgetBar } from "./huishoudboekje";
import { formatCurrency } from "./format";
import { currentPeriod, dayInPeriod, periodLabelFor } from "./period";

export type Alert = { id: string; message: string; href: string };

/**
 * Een melding als een hoofdpost bijna op is (vanaf 85% van het budget) of over het budget heen gaat. Het id bevat de
 * maand en de fase, zodat je per maand en per fase één keer een melding krijgt.
 */
export function budgetAlerts(bars: BudgetBar[], month: string): Alert[] {
  const alerts: Alert[] = [];
  for (const bar of bars) {
    if (bar.status === "over") {
      alerts.push({
        id: `budget-over-${bar.sectionId}-${month}`,
        message: `${bar.label}: je zit ${formatCurrency(Math.abs(bar.left))} boven je budget van deze maand`,
        href: "/dashboard/huishoudboekje",
      });
    } else if (bar.status === "bijna") {
      alerts.push({
        id: `budget-bijna-${bar.sectionId}-${month}`,
        message: `${bar.label}: ${Math.round(bar.ratio * 100)}% van je budget is op, nog ${formatCurrency(bar.left)} over`,
        href: "/dashboard/huishoudboekje",
      });
    }
  }
  return alerts;
}

/**
 * Een herinnering om het afschrift in te lezen: er is eerder wel eens iets ingelezen, maar deze maand nog niet, en de
 * maand is al een week oud.
 */
export function statementAlert(lastTransactionDate: string | null, today: string, startDay = 1): Alert | null {
  if (!lastTransactionDate) return null;
  const month = currentPeriod(today, startDay);
  if (dayInPeriod(today, startDay) < 8 || periodLabelFor(lastTransactionDate, startDay) >= month) return null;
  return { id: `afschrift-${month}`, message: "Je hebt deze maand nog geen bankafschrift ingelezen", href: "/dashboard/bank" };
}
