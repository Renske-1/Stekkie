"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addIncome(formData: FormData) {
  const supabase = await createClient();

  const hours = String(formData.get("hours") ?? "").trim();

  const { error } = await supabase.from("extra_income").insert({
    week_start: String(formData.get("week_start")),
    amount: Number(formData.get("amount")),
    hours: hours ? Number(hours) : null,
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/extra-inkomsten");
}

export async function updateIncome(id: string, formData: FormData) {
  const supabase = await createClient();

  const hours = String(formData.get("hours") ?? "").trim();

  const { error } = await supabase
    .from("extra_income")
    .update({
      week_start: String(formData.get("week_start")),
      amount: Number(formData.get("amount")),
      hours: hours ? Number(hours) : null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/extra-inkomsten");
}

export async function deleteIncome(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("extra_income").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/extra-inkomsten");
}
