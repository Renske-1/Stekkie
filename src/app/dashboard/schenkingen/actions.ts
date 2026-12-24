"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addGift(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("gifts").insert({
    date: String(formData.get("date")),
    amount: Number(formData.get("amount")),
    status: String(formData.get("status")),
    arranged_by: String(formData.get("arranged_by") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/schenkingen");
}

export async function updateGift(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("gifts")
    .update({
      date: String(formData.get("date")),
      amount: Number(formData.get("amount")),
      status: String(formData.get("status")),
      arranged_by: String(formData.get("arranged_by") ?? "") || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/schenkingen");
}

export async function deleteGift(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("gifts").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/schenkingen");
}
