export type ReviewTransaction = {
  date: string; // YYYY-MM-DD
  amount: number; // positief = binnengekomen, negatief = uitgegeven
  status: "nieuw" | "vast" | "onvoorzien" | "genegeerd";
  section_id: string | null;
};

export type ReviewSection = { id: string; label: string; type: "inkomsten" | "uitgaven" };

export type ReviewInput = {
  /** "2026" voor het hele jaar, "2026-10" voor één maand. */
  period: string;
  transactions: ReviewTransaction[];
  sections: ReviewSection[];
  /** Geplande bedrag per maand per hoofdpost (uit Vast budget, zonder schattingen). */
  plannedMonthlyBySection: Record<string, number>;
  /** Handmatig vastgelegde onvoorziene kosten (de pagina Onvoorziene kosten). */
  manualUnexpected: { date: string; amount: number }[];
};

export type ReviewMonth = { month: string; income: number; spent: number };

export type ReviewCategory = {
  sectionId: string;
  label: string;
  type: "inkomsten" | "uitgaven";
  planned: number;
  actual: number;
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

const inPeriod = (date: string, period: string) => date.startsWith(period);

function monthsOf(period: string) {
  if (period.length === 7) return [period];
  return Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, "0")}`);
}

/**
 * Vat de ingelezen afschriften samen voor een jaar of maand en zet ze naast het plan uit Vast budget.
 * Genegeerde regels tellen nergens mee. Een terugbetaling (positief bedrag bij een uitgavenpost) verlaagt de uitgave.
 */
export function computeReview(input: ReviewInput): Review {
  const counted = input.transactions.filter((t) => t.status !== "genegeerd" && inPeriod(t.date, input.period));

  const months: ReviewMonth[] = monthsOf(input.period).map((month) => {
    const rows = counted.filter((t) => t.date.startsWith(month));
    return {
      month,
      income: rows.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
      spent: rows.filter((t) => t.amount < 0).reduce((sum, t) => sum - t.amount, 0),
    };
  });

  const monthsWithData = months.filter((m) => counted.some((t) => t.date.startsWith(m.month))).length;

  const categories: ReviewCategory[] = input.sections
    .map((section) => {
      const actual = counted
        .filter((t) => t.status === "vast" && t.section_id === section.id)
        .reduce((sum, t) => sum + (section.type === "uitgaven" ? -t.amount : t.amount), 0);
      const planned = (input.plannedMonthlyBySection[section.id] ?? 0) * monthsWithData;
      return { sectionId: section.id, label: section.label, type: section.type, planned, actual };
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
    onvoorzienManual: input.manualUnexpected
      .filter((e) => inPeriod(e.date, input.period))
      .reduce((sum, e) => sum + e.amount, 0),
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
