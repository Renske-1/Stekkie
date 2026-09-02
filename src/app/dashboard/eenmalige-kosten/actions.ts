"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addOneTimeCost(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("one_time_costs").insert({
    description: String(formData.get("description")),
    amount: Number(formData.get("amount")),
    status: String(formData.get("status")),
    paid_by: String(formData.get("paid_by") ?? "") || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/eenmalige-kosten");
}

export async function updateOneTimeCost(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("one_time_costs")
    .update({
      description: String(formData.get("description")),
      amount: Number(formData.get("amount")),
      status: String(formData.get("status")),
      paid_by: String(formData.get("paid_by") ?? "") || null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/eenmalige-kosten");
  redirect("/dashboard/eenmalige-kosten");
}

export async function deleteOneTimeCost(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("one_time_costs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/eenmalige-kosten");
}
