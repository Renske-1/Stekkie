import { isSeasonal, plannedInMonth } from "./budget";
import { computeReview, type ReviewTransaction } from "./review";

export type BarStatus = "ruim" | "bijna" | "over" | "geen-budget";

export type BudgetBar = {
  sectionId: string;
  label: string;
  planned: number;
  spent: number;
  left: number;
  /** Hoeveel van het budget is gebruikt (0 tot 1; boven 1 = over budget). */
  ratio: number;
  status: BarStatus;
};

type SectionLike = { id: string; label: string; type: string; role?: string | null };

/**
 * Per uitgavenpost van Vast budget: hoeveel is er deze maand besteed tegenover wat begroot is. Sparen telt niet
 * als uitgave; hoofdposten zonder budget en zonder uitgaven blijven weg.
 */
export function budgetBars(sections: SectionLike[], plannedBySection: Record<string, number>, spentBySection: Record<string, number>): BudgetBar[] {
  const bars: BudgetBar[] = [];
  for (const section of sections) {
    if (section.type !== "uitgaven" || section.role === "sparen") continue;
    const planned = plannedBySection[section.id] ?? 0;
    const spent = spentBySection[section.id] ?? 0;
    if (planned <= 0.004 && spent <= 0.004) continue;

    const ratio = planned > 0 ? spent / planned : spent > 0 ? 1 : 0;
    const status: BarStatus = planned <= 0.004 ? "geen-budget" : spent > planned + 0.004 ? "over" : ratio >= 0.85 ? "bijna" : "ruim";
    bars.push({ sectionId: section.id, label: section.label, planned, spent, left: planned - spent, ratio, status });
  }
  return bars;
}

export type MonthBudgetInput = {
  /** "YYYY-MM": de maand waarin de periode begint. */
  month: string;
  /** De dag waarop de maand begint (standaard 1). */
  startDay?: number;
  sections: { id: string; label: string; type: string; role?: string | null }[];
  items: { section_id: string; amount: number | string; frequency: string; months?: number[] | null; is_estimate?: boolean }[];
  transactions: ReviewTransaction[];
  manual: { date: string; amount: number; category: string; item_id?: string | null }[];
};

/**
 * Wat er deze maand per hoofdpost begroot is en besteed (aankopen uit het boekje, overige uitgaven en ingelezen
 * bankregels samen). Schattingen tellen niet mee in het budget, net als in Vast budget.
 */
export function monthBudget({ month, startDay = 1, sections, items, transactions, manual }: MonthBudgetInput) {
  const monthNumber = Number(month.slice(5));
  const plannedBySection: Record<string, number> = {};
  for (const item of items) {
    if (item.is_estimate) continue;
    plannedBySection[item.section_id] = (plannedBySection[item.section_id] ?? 0) + plannedInMonth(item, monthNumber);
  }

  const review = computeReview({
    period: month,
    startDay,
    transactions,
    sections: sections.map((s) => ({ id: s.id, label: s.label, type: s.type as "uitgaven" | "inkomsten" })),
    plannedMonthlyBySection: {},
    manualUnexpected: manual.map((r) => ({ date: r.date, amount: Number(r.amount), category: r.category, item_id: r.item_id ?? null })),
  });
  const spentBySection: Record<string, number> = {};
  for (const c of review.categories) spentBySection[c.sectionId] = c.actual;

  return { bars: budgetBars(sections, plannedBySection, spentBySection), review, plannedBySection };
}

export type SeasonalIncome = { id: string; name: string; amount: number };

/**
 * Inkomsten die alleen in bepaalde maanden binnenkomen (bijv. kinderbijslag) en deze maand aan de beurt zijn.
 * Schattingen tellen niet mee.
 */
export function seasonalIncomeThisMonth(
  items: { id: string; name: string; amount: number | string; section_id: string; is_estimate?: boolean; months?: number[] | null }[],
  incomeSectionIds: Set<string>,
  month: number,
): SeasonalIncome[] {
  return items
    .filter((i) => !i.is_estimate && incomeSectionIds.has(i.section_id) && isSeasonal(i) && i.months!.includes(month))
    .map((i) => ({ id: i.id, name: i.name, amount: Number(i.amount) }));
}

/** Het label waarmee een opzij gezet bedrag in het spaarpotje komt te staan; ook gebruikt om terug te vinden wat al opzij is gezet. */
export const SET_ASIDE_PREFIX = "Opzij gezet van ";

export const setAsideNote = (name: string) => `${SET_ASIDE_PREFIX}${name}`;

/** Een redelijke voorgestelde helft, afgerond op hele euro's. */
export function suggestedSetAside(amount: number) {
  return Math.max(0, Math.round(amount / 2));
}
