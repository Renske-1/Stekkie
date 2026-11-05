import type { SupabaseClient } from "@supabase/supabase-js";
import { shiftMonth } from "./format";
import { findMovers, type Mover } from "./insights";
import { periodRange } from "./period";
import { computeReview, type ReviewTransaction } from "./review";

export type MoversResult = { up: Mover[]; down: Mover[]; comparedWith: number };

/**
 * Vergelijkt de uitgaven per hoofdpost in een periode met het gemiddelde van de (tot drie) periodes ervoor waarin iets
 * is ingelezen. Null als er in de gekozen periode niets is ingelezen.
 */
export async function loadMovers(
  supabase: SupabaseClient,
  label: string,
  startDay: number,
  sections: { id: string; label: string; type: string; role?: string | null }[],
): Promise<MoversResult | null> {
  const labels = [label, shiftMonth(label, -1), shiftMonth(label, -2), shiftMonth(label, -3)];
  const from = periodRange(labels[3], startDay).start;
  const to = periodRange(label, startDay).end;

  const [{ data: bank }, { data: manual }] = await Promise.all([
    supabase.from("bank_transactions").select("date, amount, status, section_id").gte("date", from).lte("date", to).limit(5000),
    supabase.from("unexpected_costs").select("date, amount, category").gte("date", from).lte("date", to),
  ]);

  const input = {
    startDay,
    transactions: (bank ?? []) as ReviewTransaction[],
    sections: sections.map((s) => ({ id: s.id, label: s.label, type: s.type as "uitgaven" | "inkomsten" })),
    plannedMonthlyBySection: {},
    manualUnexpected: (manual ?? []).map((r) => ({ date: r.date as string, amount: Number(r.amount), category: r.category as string })),
  };
  const reviews = labels.map((period) => computeReview({ ...input, period }));
  if (reviews[0].monthsWithData === 0) return null;

  const earlier = reviews.slice(1).filter((r) => r.monthsWithData > 0);
  const actual = (review: (typeof reviews)[number], sectionId: string) => review.categories.find((c) => c.sectionId === sectionId)?.actual ?? 0;

  const rows = sections
    .filter((s) => s.type === "uitgaven" && s.role !== "sparen")
    .map((s) => ({ label: s.label, current: actual(reviews[0], s.id), history: earlier.map((r) => actual(r, s.id)) }));

  return { ...findMovers(rows), comparedWith: earlier.length };
}
