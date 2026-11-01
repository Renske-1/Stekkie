import type { SupabaseClient } from "@supabase/supabase-js";
import { shiftMonth } from "./format";
import { dayInPeriod, periodRange, periodTitle } from "./period";
import { computeReview, type ReviewTransaction } from "./review";
import { closingLabel, closingSurplus } from "./monthClose";
import { setAsideNote } from "./huishoudboekje";

export type Closing = { periodName: string; surplus: number; label: string; buckets: { id: string; name: string }[] };

/** Is de vorige periode net voorbij, en bleef er geld over dat je nog niet hebt opzij gezet? */
export async function loadClosing(supabase: SupabaseClient, thisPeriod: string, startDay: number, today: string): Promise<Closing | null> {
  // Alleen in de eerste dagen van een nieuwe periode.
  if (dayInPeriod(today, startDay) > 12) return null;

  const previous = shiftMonth(thisPeriod, -1);
  const { start, end } = periodRange(previous, startDay);
  const [{ data: bank }, { data: manual }] = await Promise.all([
    supabase.from("bank_transactions").select("date, amount, status, section_id").gte("date", start).lte("date", end).limit(2000),
    supabase.from("unexpected_costs").select("date, amount, category").gte("date", start).lte("date", end),
  ]);

  const review = computeReview({
    period: previous,
    startDay,
    transactions: (bank ?? []) as ReviewTransaction[],
    sections: [],
    plannedMonthlyBySection: {},
    manualUnexpected: (manual ?? []).map((r) => ({ date: r.date as string, amount: Number(r.amount), category: r.category as string })),
  });
  const surplus = closingSurplus(review);
  if (surplus === null) return null;

  const periodName = periodTitle(previous, startDay);
  const label = closingLabel(periodName);
  const [{ count }, { data: buckets }] = await Promise.all([
    supabase.from("savings_bucket_entries").select("id", { count: "exact", head: true }).eq("note", setAsideNote(label)),
    supabase.from("savings_buckets").select("id, name").order("created_at", { ascending: true }),
  ]);
  if ((count ?? 0) > 0) return null;

  return { periodName, surplus, label, buckets: (buckets ?? []) as { id: string; name: string }[] };
}
