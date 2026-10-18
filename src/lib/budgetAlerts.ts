import type { BudgetBar } from "./huishoudboekje";
import { formatCurrency } from "./format";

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
export function statementAlert(lastTransactionDate: string | null, today: string): Alert | null {
  if (!lastTransactionDate) return null;
  const month = today.slice(0, 7);
  if (Number(today.slice(8, 10)) < 8 || lastTransactionDate.slice(0, 7) >= month) return null;
  return { id: `afschrift-${month}`, message: "Je hebt deze maand nog geen bankafschrift ingelezen", href: "/dashboard/bank" };
}
