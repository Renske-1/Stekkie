"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { moveInOrder } from "@/lib/budget";
import { todayISO } from "@/lib/format";

/**
 * Hoe telt een post mee? "verdeeld": omgerekend naar een maandbedrag met de gekozen frequentie.
 * "maanden": het hele bedrag alleen in de aangevinkte maanden (de frequentie is dan niet van belang).
 */
function parseSchedule(formData: FormData): { frequency: string; months: number[] | null; pay_day: number | null } {
  const rawDay = String(formData.get("pay_day") ?? "").trim();
  const day = rawDay === "" ? null : Number(rawDay);
  if (day !== null && (!Number.isInteger(day) || day < 1 || day > 31)) throw new Error("Kies een dag van de maand tussen 1 en 31.");

  if (String(formData.get("schedule") ?? "verdeeld") !== "maanden") {
    const frequency = String(formData.get("frequency"));
    // Een vaste dag heeft alleen zin als je weet in welke maand: bij een maandelijkse post is dat elke maand.
    return { frequency, months: null, pay_day: frequency === "maand" ? day : null };
  }
  const months = [...new Set(formData.getAll("months").map((m) => Number(m)))].filter((m) => Number.isInteger(m) && m >= 1 && m <= 12).sort((a, b) => a - b);
  if (months.length === 0) throw new Error("Kies minstens één maand waarin dit bedrag meetelt.");
  return { frequency: "jaar", months, pay_day: day };
}

export async function addBudgetItem(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("budget_items").insert({
    section_id: String(formData.get("section_id")),
    name: String(formData.get("name")),
    amount: Number(formData.get("amount")),
    ...parseSchedule(formData),
    is_estimate: formData.has("is_estimate"),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function updateBudgetItem(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("budget_items")
    .update({
      section_id: String(formData.get("section_id")),
      name: String(formData.get("name")),
      amount: Number(formData.get("amount")),
      ...parseSchedule(formData),
      is_estimate: formData.has("is_estimate"),
    })
    .eq("id", id);

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

/** Zet een schatting om naar een definitief bedrag, zodat hij meetelt in de totalen. */
export async function confirmBudgetItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").update({ is_estimate: false }).eq("id", id);
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function deleteBudgetItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function addBudgetSection(formData: FormData) {
  const supabase = await createClient();

  const label = String(formData.get("label") ?? "").trim();
  if (!label) throw new Error("Vul een naam in.");

  const type = String(formData.get("type"));
  // Nieuwe hoofdpost komt onderaan zijn lijst.
  const { data: last } = await supabase
    .from("budget_sections")
    .select("sort_order")
    .eq("type", type)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("budget_sections").insert({
    label,
    type,
    role: String(formData.get("role") ?? "normaal"),
    sort_order: (last?.sort_order ?? -1) + 1,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

/** Schuift een hoofdpost één plek omhoog of omlaag binnen inkomsten of uitgaven. */
export async function moveBudgetSection(id: string, direction: "up" | "down") {
  if (direction !== "up" && direction !== "down") throw new Error("Ongeldige richting.");
  const supabase = await createClient();

  const { data: current } = await supabase.from("budget_sections").select("type").eq("id", id).maybeSingle();
  if (!current) throw new Error("Hoofdpost niet gevonden.");

  const { data: siblings, error } = await supabase
    .from("budget_sections")
    .select("id")
    .eq("type", current.type)
    .order("sort_order")
    .order("created_at", { ascending: true });
  if (error) throw new Error(friendlyError(error));

  const ids = (siblings ?? []).map((s) => s.id as string);
  const next = moveInOrder(ids, id, direction);
  if (next === ids) return;

  // Alles opnieuw doornummeren, zodat gelijke of ontbrekende nummers nooit voor verwarring zorgen.
  for (let i = 0; i < next.length; i++) {
    const { error: updateError } = await supabase.from("budget_sections").update({ sort_order: i }).eq("id", next[i]);
    if (updateError) throw new Error(friendlyError(updateError));
  }

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function deleteBudgetSection(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_sections").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function updateHouseholdSplit(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("household_split").upsert({
    person1_name: String(formData.get("person1_name") ?? "").trim() || "Persoon 1",
    person1_income: Number(formData.get("person1_income") ?? 0),
    person2_name: String(formData.get("person2_name") ?? "").trim() || "Persoon 2",
    person2_income: Number(formData.get("person2_income") ?? 0),
    method: String(formData.get("method") ?? "inkomen"),
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

export async function addSharedExpense(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("shared_expenses").insert({
    date: String(formData.get("date") ?? "") || todayISO(),
    description: String(formData.get("description")),
    amount: Number(formData.get("amount")),
    paid_by: String(formData.get("paid_by")),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

/** Legt een terugbetaling tussen de twee personen vast, zodat het saldo weer op nul komt. */
export async function settleSharedExpenses(payer: "person1" | "person2", amount: number) {
  if (payer !== "person1" && payer !== "person2") throw new Error("Ongeldige persoon.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Er is niets om af te rekenen.");

  const supabase = await createClient();
  const { error } = await supabase.from("shared_expenses").insert({
    date: todayISO(),
    description: "Terugbetaling",
    amount: Math.round(amount * 100) / 100,
    paid_by: payer,
    kind: "verrekening",
  });
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

export async function deleteSharedExpense(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shared_expenses").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/budget");
}
