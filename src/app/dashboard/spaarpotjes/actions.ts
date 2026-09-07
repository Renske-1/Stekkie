"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addBucket(formData: FormData) {
  const supabase = await createClient();

  const targetRaw = String(formData.get("target_amount") ?? "").trim();

  const { error } = await supabase.from("savings_buckets").insert({
    name: String(formData.get("name")),
    target_amount: targetRaw ? Number(targetRaw) : null,
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/spaarpotjes");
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

  revalidatePath("/dashboard/spaarpotjes");
}

export async function deleteBucket(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_buckets").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/spaarpotjes");
}

export async function addEntry(bucketId: string, formData: FormData) {
  const supabase = await createClient();

  const type = String(formData.get("type") ?? "inleg");
  const rawAmount = Math.abs(Number(formData.get("amount")));
  const amount = type === "opname" ? -rawAmount : rawAmount;

  const { error } = await supabase.from("savings_bucket_entries").insert({
    bucket_id: bucketId,
    amount,
    date: String(formData.get("date") ?? new Date().toISOString().slice(0, 10)),
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/spaarpotjes");
}

export async function deleteEntry(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_bucket_entries").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/spaarpotjes");
}
