"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addPurchase(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("purchases").insert({
    floor: String(formData.get("floor") ?? "") || null,
    room: String(formData.get("room") ?? "") || null,
    category: String(formData.get("category")),
    item: String(formData.get("item")),
    amount_now: Number(formData.get("amount_now") ?? 0) || 0,
    amount_later: Number(formData.get("amount_later") ?? 0) || 0,
    receipt_path: String(formData.get("receipt_path") ?? "") || null,
    planning_task_id: String(formData.get("planning_task_id") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/aankopen");
}

export async function updatePurchase(id: string, formData: FormData) {
  const supabase = await createClient();

  const update: Record<string, unknown> = {
    floor: String(formData.get("floor") ?? "") || null,
    room: String(formData.get("room") ?? "") || null,
    category: String(formData.get("category")),
    item: String(formData.get("item")),
    amount_now: Number(formData.get("amount_now") ?? 0) || 0,
    amount_later: Number(formData.get("amount_later") ?? 0) || 0,
    paid_amount: Number(formData.get("paid_amount") ?? 0) || 0,
    planning_task_id: String(formData.get("planning_task_id") ?? "") || null,
  };

  const receiptPath = String(formData.get("receipt_path") ?? "");
  if (receiptPath) update.receipt_path = receiptPath;

  const { error } = await supabase.from("purchases").update(update).eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/aankopen");
}

export async function deletePurchase(id: string) {
  const supabase = await createClient();
  const { data: row } = await supabase.from("purchases").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("purchases").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  if (row?.receipt_path) await supabase.storage.from("documenten").remove([row.receipt_path]);
  revalidatePath("/dashboard/aankopen");
}

export async function getReceiptUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrl(path, 60 * 5);
  return data?.signedUrl ?? null;
}
