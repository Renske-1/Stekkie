import type { SupabaseClient } from "@supabase/supabase-js";
import { periodRange } from "./period";
import { SET_ASIDE_PREFIX, seasonalIncomeThisMonth, type SeasonalIncome } from "./huishoudboekje";

export type SetAsideData = {
  incomes: SeasonalIncome[];
  buckets: { id: string; name: string }[];
  /** Naam van de inkomstenpost -> wat er in deze maand al opzij is gezet. */
  alreadySet: Record<string, number>;
};

/** Welke inkomsten (zoals kinderbijslag) komen deze maand binnen, en wat is daarvan al in een spaarpotje gezet? */
export async function loadSetAside(
  supabase: SupabaseClient,
  month: string,
  items: { id: string; name: string; amount: number | string; section_id: string; is_estimate?: boolean; months?: number[] | null }[],
  sections: { id: string; type: string }[],
  startDay = 1,
): Promise<SetAsideData> {
  const incomeIds = new Set(sections.filter((s) => s.type === "inkomsten").map((s) => s.id));
  const incomes = seasonalIncomeThisMonth(items, incomeIds, Number(month.slice(5)));
  if (incomes.length === 0) return { incomes, buckets: [], alreadySet: {} };

  const { start, end } = periodRange(month, startDay);
  const [{ data: buckets }, { data: entries }] = await Promise.all([
    supabase.from("savings_buckets").select("id, name").order("created_at", { ascending: true }),
    supabase.from("savings_bucket_entries").select("amount, note").gte("date", start).lte("date", end).like("note", `${SET_ASIDE_PREFIX}%`),
  ]);

  const alreadySet: Record<string, number> = {};
  for (const entry of entries ?? []) {
    const name = String(entry.note ?? "").slice(SET_ASIDE_PREFIX.length);
    alreadySet[name] = (alreadySet[name] ?? 0) + Number(entry.amount);
  }
  return { incomes, buckets: (buckets ?? []) as { id: string; name: string }[], alreadySet };
}
