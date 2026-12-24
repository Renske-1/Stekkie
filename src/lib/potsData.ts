import type { SupabaseClient } from "@supabase/supabase-js";
import { type BudgetSectionRow } from "./budget";
import { fetchAll } from "./fetchAll";
import { todayISO } from "./format";
import { getMonthStartDay } from "./monthStart";
import { currentPeriod } from "./period";
import { computePots, monthsToSave, type Pot, type PotEntryRow, type PotRow } from "./pots";

type Items = Parameters<typeof computePots>[0]["items"];

/** De potjes van dit huishouden, of null zolang stap 85 niet in de database staat. */
export async function loadPots(supabase: SupabaseClient, sections: BudgetSectionRow[], items: Items, startDay: number): Promise<Pot[] | null> {
  const { data: pots, error } = await supabase.from("reserve_pots").select("category, start_date, started_at, start_amount");
  if (error) return null;
  const rows = (pots ?? []) as PotRow[];
  const current = currentPeriod(todayISO(), startDay);
  if (rows.length === 0) return computePots({ sections, items, pots: [], entries: [], bank: [], costs: [], current, startDay });

  const since = rows.map((p) => p.start_date).sort()[0];
  const [entries, bank, costs] = await Promise.all([
    fetchAll((a, b) => supabase.from("reserve_entries").select("id, category, month, date, amount, note, created_at").order("id").range(a, b)),
    fetchAll((a, b) => supabase.from("bank_transactions").select("id, date, amount, status, item_id, counterparty, created_at").gte("date", since).in("status", ["vast", "onvoorzien"]).order("id").range(a, b)),
    fetchAll((a, b) => supabase.from("unexpected_costs").select("id, date, amount, category, description, item_id, kind, created_at").gte("date", since).order("id").range(a, b)),
  ]);
  // Een saldo waar iets in ontbreekt is erger dan een foutmelding.
  const failed = entries.error ?? bank.error ?? costs.error;
  if (failed) throw new Error(`Potjes laden mislukt: ${failed.message}`);

  return computePots({ sections, items, pots: rows, entries: entries.data as PotEntryRow[], bank: bank.data, costs: costs.data, current, startDay });
}

/** Dagelijkse taak (zonder inlog, dus steeds per huishouden gefilterd): legt vast wat er in afgelopen maanden bij kwam. */
export async function savePotMonths(admin: SupabaseClient): Promise<number> {
  const { data: pots, error } = await admin.from("reserve_pots").select("user_id, category, start_date, started_at, start_amount");
  if (error) return 0;
  let saved = 0;
  for (const owner of new Set((pots ?? []).map((p) => p.user_id as string))) {
    const startDay = await getMonthStartDay(admin, owner);
    const [sections, items, entries] = await Promise.all([
      admin.from("budget_sections").select("id, label, type, role").eq("user_id", owner),
      admin.from("budget_items").select("*").eq("user_id", owner),
      admin.from("reserve_entries").select("category, month").eq("user_id", owner).not("month", "is", null),
    ]);
    if (sections.error || items.error || entries.error) continue;
    const rows = monthsToSave({
      pots: (pots ?? []).filter((p) => p.user_id === owner) as PotRow[],
      entries: entries.data,
      sections: sections.data as BudgetSectionRow[],
      items: items.data as Items,
      current: currentPeriod(todayISO(), startDay),
      startDay,
    });
    if (rows.length === 0) continue;
    const { error: saveError } = await admin.from("reserve_entries").upsert(rows.map((r) => ({ ...r, user_id: owner })), { onConflict: "user_id,category,month", ignoreDuplicates: true });
    if (!saveError) saved += rows.length;
  }
  return saved;
}
