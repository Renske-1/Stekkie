"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";

export async function addBudgetItem(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("budget_items").insert({
    section_id: String(formData.get("section_id")),
    name: String(formData.get("name")),
    amount: Number(formData.get("amount")),
    frequency: String(formData.get("frequency")),
    is_estimate: formData.has("is_estimate"),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

export async function updateBudgetItem(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("budget_items")
    .update({
      section_id: String(formData.get("section_id")),
      name: String(formData.get("name")),
      amount: Number(formData.get("amount")),
      frequency: String(formData.get("frequency")),
      is_estimate: formData.has("is_estimate"),
    })
    .eq("id", id);

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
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

  const { error } = await supabase.from("budget_sections").insert({
    label,
    type: String(formData.get("type")),
    role: String(formData.get("role") ?? "normaal"),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/budget");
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

export async function deleteSharedExpense(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shared_expenses").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/budget");
}
