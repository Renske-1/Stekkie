"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";

export async function addBuildCost(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("build_costs").insert({
    date: String(formData.get("date")),
    category: String(formData.get("category")),
    description: String(formData.get("description") ?? "") || null,
    amount: Number(formData.get("amount")),
    paid_amount: Number(formData.get("paid_amount") ?? 0) || 0,
    status: String(formData.get("status")),
    receipt_path: String(formData.get("receipt_path") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/kosten");
}

export async function updateBuildCost(id: string, formData: FormData) {
  const supabase = await createClient();

  const update: Record<string, unknown> = {
    date: String(formData.get("date")),
    category: String(formData.get("category")),
    description: String(formData.get("description") ?? "") || null,
    amount: Number(formData.get("amount")),
    paid_amount: Number(formData.get("paid_amount") ?? 0) || 0,
    status: String(formData.get("status")),
  };

  const receiptPath = String(formData.get("receipt_path") ?? "");
  if (receiptPath) update.receipt_path = receiptPath;

  const { error } = await supabase.from("build_costs").update(update).eq("id", id);
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/kosten");
}

export async function deleteBuildCost(id: string) {
  const supabase = await createClient();
  const { data: row } = await supabase.from("build_costs").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("build_costs").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  if (row?.receipt_path) await supabase.storage.from("documenten").remove([row.receipt_path]);
  revalidatePath("/dashboard/kosten");
}

export async function getReceiptUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrl(path, 60 * 5);
  return data?.signedUrl ?? null;
}

export async function updateBouwdepot(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const raw = String(formData.get("bouwdepot_totaal") ?? "");
  const value = raw === "" ? null : Number(raw);

  const { error } = await supabase
    .from("household_settings")
    .upsert({
      owner_id: await getHouseholdOwnerId(supabase),
      bouwdepot_totaal: value,
      updated_at: new Date().toISOString(),
    });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/kosten");
}
