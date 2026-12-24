"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import { setAsideNote } from "@/lib/huishoudboekje";

export async function addSavingsGoal(formData: FormData) {
  const supabase = await createClient();

  const startBalanceRaw = String(formData.get("start_balance") ?? "");

  const { error } = await supabase.from("savings_goals").insert({
    month: `${String(formData.get("month"))}-01`,
    monthly_goal: Number(formData.get("monthly_goal")),
    start_balance: startBalanceRaw ? Number(startBalanceRaw) : null,
  });

  if (error) throw new UserError(friendlyError(error));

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

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteSavingsGoal(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/sparen");
}

/** De streefdatum van een spaarpotje (optioneel, "YYYY-MM-DD"). */
function targetDateFrom(formData: FormData) {
  const raw = String(formData.get("target_date") ?? "").trim();
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new UserError("De streefdatum klopt niet.");
  return raw;
}

export async function addBucket(formData: FormData) {
  const supabase = await createClient();

  const targetRaw = String(formData.get("target_amount") ?? "").trim();

  const { error } = await supabase.from("savings_buckets").insert({
    name: String(formData.get("name")),
    target_amount: targetRaw ? Number(targetRaw) : null,
    target_date: targetDateFrom(formData),
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new UserError(friendlyError(error));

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
      target_date: targetDateFrom(formData),
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteBucket(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_buckets").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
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

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/sparen");
}

export async function deleteEntry(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("savings_bucket_entries").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/sparen");
}

/**
 * Zet een deel van een inkomen dat niet elke maand binnenkomt (kinderbijslag) opzij in een spaarpotje. Het bedrag
 * komt als inleg in het potje, met een notitie waaraan we later zien wat er al opzij is gezet.
 */
export async function setAside(formData: FormData) {
  const label = String(formData.get("label") ?? "").trim().slice(0, 80);
  if (!label) throw new UserError("Er ontbreekt een omschrijving.");

  const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 100000) throw new UserError("Vul een geldig bedrag in.");

  const supabase = await createClient();
  let bucketId = String(formData.get("bucket_id") ?? "");

  const newName = String(formData.get("new_bucket_name") ?? "").trim().slice(0, 60);
  if (newName) {
    const { data: created, error } = await supabase.from("savings_buckets").insert({ name: newName }).select("id").single();
    if (error || !created) throw new UserError(friendlyError(error ?? { message: "" }));
    bucketId = created.id as string;
  }
  if (!/^[0-9a-f-]{36}$/.test(bucketId)) throw new UserError("Kies een spaarpotje.");

  const { error } = await supabase
    .from("savings_bucket_entries")
    .insert({ bucket_id: bucketId, amount: Math.round(amount * 100) / 100, date: todayISO(), note: setAsideNote(label) });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/sparen");
  revalidatePath("/dashboard/huishoudboekje");
  revalidatePath("/dashboard");
}
