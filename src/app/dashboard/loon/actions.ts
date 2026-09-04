"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addWage(formData: FormData) {
  const supabase = await createClient();

  const hours = String(formData.get("hours") ?? "").trim();

  const { error } = await supabase.from("canteen_wages").insert({
    week_start: String(formData.get("week_start")),
    amount: Number(formData.get("amount")),
    hours: hours ? Number(hours) : null,
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/loon");
}

export async function updateWage(id: string, formData: FormData) {
  const supabase = await createClient();

  const hours = String(formData.get("hours") ?? "").trim();

  const { error } = await supabase
    .from("canteen_wages")
    .update({
      week_start: String(formData.get("week_start")),
      amount: Number(formData.get("amount")),
      hours: hours ? Number(hours) : null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/loon");
  redirect("/dashboard/loon");
}

export async function deleteWage(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("canteen_wages").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/loon");
}
