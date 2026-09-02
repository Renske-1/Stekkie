"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addSavingsGoal(formData: FormData) {
  const supabase = await createClient();

  const startBalanceRaw = String(formData.get("start_balance") ?? "");

  const { error } = await supabase.from("savings_goals").insert({
    month: `${String(formData.get("month"))}-01`,
    monthly_goal: Number(formData.get("monthly_goal")),
    start_balance: startBalanceRaw ? Number(startBalanceRaw) : null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/spaardoelen");
}

export async function updateSavingsGoal(id: string, formData: FormData) {
  const supabase = await createClient();
  const endBalanceRaw = String(formData.get("end_balance") ?? "");
  const startBalanceRaw = String(formData.get("start_balance") ?? "");

  const { error } = await supabase
    .from("savings_goals")
    .update({
      month: `${String(formData.get("month"))}-01`,
      monthly_goal: Number(formData.get("monthly_goal")),
      start_balance: startBalanceRaw ? Number(startBalanceRaw) : null,
      end_balance: endBalanceRaw ? Number(endBalanceRaw) : null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/spaardoelen");
  redirect("/dashboard/spaardoelen");
}

export async function deleteSavingsGoal(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/spaardoelen");
}
