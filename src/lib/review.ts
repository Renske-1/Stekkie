import { periodLabelFor } from "./period";

export type ReviewTransaction = {
  date: string; // YYYY-MM-DD
  amount: number; // positief = binnengekomen, negatief = uitgegeven
  status: "nieuw" | "vast" | "onvoorzien" | "genegeerd";
  section_id: string | null;
  item_id?: string | null;
};

export type ReviewSection = { id: string; label: string; type: "inkomsten" | "uitgaven" };

export type ReviewInput = {
  /** De dag waarop een maand begint (standaard 1). Bij 20 loopt "oktober" van 20 oktober tot en met 19 november. */
  startDay?: number;
  /** "2026" voor het hele jaar, "2026-10" voor één maand. */
  period: string;
  transactions: ReviewTransaction[];
  sections: ReviewSection[];
  /** Geplande bedrag per maand per hoofdpost (uit Vast budget, zonder schattingen). */
  plannedMonthlyBySection: Record<string, number>;
  /** De posten van Vast budget, en het geplande bedrag per maand per post (zonder schattingen). */
  items?: { id: string; section_id: string; name: string }[];
  plannedMonthlyByItem?: Record<string, number>;
  /** Posten die alleen in bepaalde maanden tellen: het hele bedrag in elk van die maanden (1 = januari). */
  seasonalItems?: { id: string; section_id: string; amount: number; months: number[] }[];
  /**
   * Handmatig vastgelegde overige uitgaven. Heeft de categorie dezelfde naam als een hoofdpost uit Vast budget,
   * dan telt de uitgave bij die hoofdpost mee; anders blijft hij apart staan.
   */
  manualUnexpected: { date: string; amount: number; category?: string; item_id?: string | null }[];
};

export type ReviewMonth = { month: string; income: number; spent: number };

export type ReviewItem = { itemId: string; name: string; planned: number; actual: number };

export type ReviewCategory = {
  sectionId: string;
  label: string;
  type: "inkomsten" | "uitgaven";
  planned: number;
  actual: number;
  /** Het deel van `actual` dat uit Overige uitgaven komt (de rest komt van bankafschriften). */
  manual: number;
  /** Per post van deze hoofdpost wat gepland en uitgegeven is. */
  items: ReviewItem[];
  /** Het deel van `actual` dat nog niet aan een post is gekoppeld. */
  unassigned: number;
};

export type Review = {
  months: ReviewMonth[];
  /** Aantal maanden in de periode waar iets is ingelezen; het plan wordt hiermee vermenigvuldigd. */
  monthsWithData: number;
  income: number;
  spent: number;
  categories: ReviewCategory[];
  onvoorzienBank: number;
  onvoorzienManual: number;
  unsortedSpent: number;
  unsortedIncome: number;
  unsortedCount: number;
};

const normalize = (text: string) => text.trim().toLowerCase();

function monthsOf(period: string) {
  if (period.length === 7) return [period];
  return Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, "0")}`);
}

/**
 * Vat de ingelezen afschriften samen voor een jaar of maand en zet ze naast het plan uit Vast budget.
 * Genegeerde regels tellen nergens mee. Een terugbetaling (positief bedrag bij een uitgavenpost) verlaagt de uitgave.
 */
export function computeReview(input: ReviewInput): Review {
  const startDay = input.startDay ?? 1;
  const labelOf = (date: string) => periodLabelFor(date, startDay);
  const inPeriod = (date: string, period: string) => labelOf(date).startsWith(period);
  const inMonth = (date: string, month: string) => labelOf(date) === month;
  const counted = input.transactions.filter((t) => t.status !== "genegeerd" && inPeriod(t.date, input.period));
  const manual = input.manualUnexpected.filter((e) => inPeriod(e.date, input.period));

  const months: ReviewMonth[] = monthsOf(input.period).map((month) => {
    const rows = counted.filter((t) => inMonth(t.date, month));
    return {
      month,
      income: rows.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
      spent:
        rows.filter((t) => t.amount < 0).reduce((sum, t) => sum - t.amount, 0) +
        manual.filter((e) => inMonth(e.date, month)).reduce((sum, e) => sum + e.amount, 0),
    };
  });

  const monthsWithData = months.filter(
    (m) => counted.some((t) => inMonth(t.date, m.month)) || manual.some((e) => inMonth(e.date, m.month)),
  ).length;

  // Posten die alleen in bepaalde maanden tellen: het bedrag voor elke maand met gegevens die erbij hoort.
  const dataMonthNumbers = months.filter((m) => counted.some((t) => inMonth(t.date, m.month)) || manual.some((e) => inMonth(e.date, m.month))).map((m) => Number(m.month.slice(5)));
  const seasonalById = new Map((input.seasonalItems ?? []).map((i) => [i.id, i]));
  const seasonalPlanned = (item: { amount: number; months: number[] }) => item.amount * dataMonthNumbers.filter((n) => item.months.includes(n)).length;

  // Een overige uitgave hoort bij de uitgavenpost met dezelfde naam als zijn categorie.
  const sectionForCategory = (category: string | undefined) =>
    category ? input.sections.find((s) => s.type === "uitgaven" && normalize(s.label) === normalize(category)) : undefined;
  const manualBySection = new Map<string, number>();
  let manualUnmatched = 0;
  for (const e of manual) {
    const section = sectionForCategory(e.category);
    if (section) manualBySection.set(section.id, (manualBySection.get(section.id) ?? 0) + e.amount);
    else manualUnmatched += e.amount;
  }

  const categories: ReviewCategory[] = input.sections
    .map((section) => {
      const fromBank = counted
        .filter((t) => t.status === "vast" && t.section_id === section.id)
        .reduce((sum, t) => sum + (section.type === "uitgaven" ? -t.amount : t.amount), 0);
      const manualPart = manualBySection.get(section.id) ?? 0;
      const planned =
        (input.plannedMonthlyBySection[section.id] ?? 0) * monthsWithData +
        (input.seasonalItems ?? []).filter((i) => i.section_id === section.id).reduce((sum, i) => sum + seasonalPlanned(i), 0);

      // Per post: alleen uitgaven die echt bij een post van déze hoofdpost horen tellen mee.
      const sectionItems = (input.items ?? []).filter((i) => i.section_id === section.id);
      const sign = section.type === "uitgaven" ? -1 : 1;
      const items: ReviewItem[] = sectionItems
        .map((item) => {
          const bank = counted
            .filter((t) => t.status === "vast" && t.section_id === section.id && t.item_id === item.id)
            .reduce((sum, t) => sum + sign * t.amount, 0);
          const manualItem =
            section.type !== "uitgaven"
              ? 0
              : manual
                  .filter((e) => e.item_id === item.id && normalize(e.category ?? "") === normalize(section.label))
                  .reduce((sum, e) => sum + e.amount, 0);
          return {
            itemId: item.id,
            name: item.name,
            planned: seasonalById.has(item.id)
              ? seasonalPlanned(seasonalById.get(item.id)!)
              : (input.plannedMonthlyByItem?.[item.id] ?? 0) * monthsWithData,
            actual: bank + manualItem,
          };
        })
        .filter((i) => i.planned > 0 || Math.abs(i.actual) > 0.004);
      const actual = fromBank + manualPart;
      const unassigned = actual - items.reduce((sum, i) => sum + i.actual, 0);

      return { sectionId: section.id, label: section.label, type: section.type, planned, actual, manual: manualPart, items, unassigned };
    })
    .filter((c) => c.planned > 0 || Math.abs(c.actual) > 0.004);

  const onvoorzien = counted.filter((t) => t.status === "onvoorzien");
  const open = counted.filter((t) => t.status === "nieuw");

  return {
    months,
    monthsWithData,
    income: months.reduce((sum, m) => sum + m.income, 0),
    spent: months.reduce((sum, m) => sum + m.spent, 0),
    categories,
    onvoorzienBank: onvoorzien.reduce((sum, t) => sum - t.amount, 0),
    onvoorzienManual: manualUnmatched,
    unsortedSpent: open.filter((t) => t.amount < 0).reduce((sum, t) => sum - t.amount, 0),
    unsortedIncome: open.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
    unsortedCount: open.length,
  };
}

export type PlanProgress = {
  /** Hoeveel van het plan al is uitgegeven (mag boven 100 komen). */
  percent: number;
  /** Hoeveel van de maand voorbij is (0–100). */
  elapsedPercent: number;
  /** Plan min uitgegeven; negatief als je er al overheen zit. */
  remaining: number;
  /** Sneller uitgegeven dan de maand vordert, of al boven het plan. */
  ahead: boolean;
};

/** Zet de uitgaven van de lopende maand naast het plan en naast hoever de maand is. */
export function planProgress(spent: number, planned: number, dayOfMonth: number, daysInMonth: number): PlanProgress {
  const elapsed = daysInMonth > 0 ? Math.min(1, Math.max(0, dayOfMonth / daysInMonth)) : 0;
  const percent = planned > 0 ? (spent / planned) * 100 : 0;
  return {
    percent,
    elapsedPercent: elapsed * 100,
    remaining: planned - spent,
    ahead: planned > 0 && (spent > planned || percent > elapsed * 100 + 10),
  };
}

// ---------------------------------------------------------------------------------------------
// Hoe goed was het begroot?
// ---------------------------------------------------------------------------------------------

export type BudgetVerdict = "goed" | "ruim" | "krap" | "niet-begroot";

export const VERDICT_LABEL: Record<BudgetVerdict, string> = {
  goed: "Goed begroot",
  ruim: "Ruim begroot",
  krap: "Te krap begroot",
  "niet-begroot": "Niet begroot",
};

/**
 * Oordeel over één post: tot 85% van het plan uitgegeven is ruim begroot, tot 5% erboven is goed
 * (een beetje afwijken hoort erbij), daarboven is het te krap. Zonder plan maar mét uitgaven: niet begroot.
 */
export function budgetVerdict(planned: number, actual: number): BudgetVerdict | null {
  if (planned <= 0.004) return actual > 0.004 ? "niet-begroot" : null;
  const ratio = actual / planned;
  if (ratio < 0.85) return "ruim";
  if (ratio <= 1.05) return "goed";
  return "krap";
}

export type BudgetAdvice = { label: string; verdict: BudgetVerdict; perMonth: number; text: string };

export type BudgetSummary = {
  planned: number;
  actual: number;
  counts: Record<BudgetVerdict, number>;
  /** Welke posten het meest bijgesteld kunnen worden, grootste afwijking eerst. */
  advice: BudgetAdvice[];
};

const MIN_ADVICE = 10; // per maand: kleinere afwijkingen zijn geen advies waard

/** Vat de uitgavenposten van een maand of jaar samen: hoeveel posten kloppen, en waar je het budget kunt bijstellen. */
export function summarizeBudget(categories: ReviewCategory[], monthsWithData: number): BudgetSummary {
  const expenses = categories.filter((c) => c.type === "uitgaven");
  const counts: Record<BudgetVerdict, number> = { goed: 0, ruim: 0, krap: 0, "niet-begroot": 0 };
  const advice: BudgetAdvice[] = [];
  const months = Math.max(1, monthsWithData);

  for (const c of expenses) {
    const verdict = budgetVerdict(c.planned, c.actual);
    if (!verdict) continue;
    counts[verdict]++;
    const perMonth = Math.round(Math.abs(c.actual - c.planned) / months);
    if (verdict === "goed" || perMonth < MIN_ADVICE) continue;
    const text =
      verdict === "krap"
        ? `${c.label}: gemiddeld € ${perMonth} per maand meer uitgegeven dan begroot. Overweeg het budget te verhogen.`
        : verdict === "ruim"
          ? `${c.label}: gemiddeld € ${perMonth} per maand over. Je kunt dit budget verlagen of het extra sparen.`
          : `${c.label}: gemiddeld € ${perMonth} per maand uitgegeven zonder dat het begroot is. Voeg het toe aan Vast budget.`;
    advice.push({ label: c.label, verdict, perMonth, text });
  }

  advice.sort((a, b) => b.perMonth - a.perMonth);
  return {
    planned: expenses.reduce((sum, c) => sum + c.planned, 0),
    actual: expenses.reduce((sum, c) => sum + c.actual, 0),
    counts,
    advice,
  };
}
