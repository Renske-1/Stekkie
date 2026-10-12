"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";

export async function addSavingsGoal(formData: FormData) {
  const supabase = await createClient();

  const startBalanceRaw = String(formData.get("start_balance") ?? "");

  const { error } = await supabase.from("savings_goals").insert({
    month: `${String(formData.get("month"))}-01`,
    monthly_goal: Number(formData.get("monthly_goal")),
    start_balance: startBalanceRaw ? Number(startBalanceRaw) : null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/sparen");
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

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteSavingsGoal(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/sparen");
}

export async function addBucket(formData: FormData) {
  const supabase = await createClient();

  const targetRaw = String(formData.get("target_amount") ?? "").trim();

  const { error } = await supabase.from("savings_buckets").insert({
    name: String(formData.get("name")),
    target_amount: targetRaw ? Number(targetRaw) : null,
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function updateBucket(id: string, formData: FormData) {
  const supabase = await createClient();

  const targetRaw = String(formData.get("target_amount") ?? "").trim();

  const { error } = await supabase
    .from("savings_buckets")
    .update({
      name: String(formData.get("name")),
      target_amount: targetRaw ? Number(targetRaw) : null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteBucket(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_buckets").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/sparen");
}

export async function addEntry(bucketId: string, formData: FormData) {
  const supabase = await createClient();

  const type = String(formData.get("type") ?? "inleg");
  const rawAmount = Math.abs(Number(formData.get("amount")));
  const amount = type === "opname" ? -rawAmount : rawAmount;

  const { error } = await supabase.from("savings_bucket_entries").insert({
    bucket_id: bucketId,
    amount,
    date: String(formData.get("date") ?? todayISO()),
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteEntry(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_bucket_entries").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/sparen");
}
