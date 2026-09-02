"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addBudgetItem(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("budget_items").insert({
    section: String(formData.get("section")),
    name: String(formData.get("name")),
    amount: Number(formData.get("amount")),
    frequency: String(formData.get("frequency")),
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/budget");
}

export async function updateBudgetItem(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("budget_items")
    .update({
      section: String(formData.get("section")),
      name: String(formData.get("name")),
      amount: Number(formData.get("amount")),
      frequency: String(formData.get("frequency")),
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/budget");
  redirect("/dashboard/budget");
}

export async function deleteBudgetItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/budget");
}
