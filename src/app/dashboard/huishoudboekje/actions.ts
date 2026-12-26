"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { parseDeductible } from "@/lib/deductible";
import { addDays, todayISO } from "@/lib/format";
import { quickOptions, type QuickOptions } from "@/lib/quickExpense";

/** De gekozen post uit Vast budget (optioneel); alleen een geldig id wordt opgeslagen. */
function itemIdFrom(formData: FormData) {
  const value = String(formData.get("item_id") ?? "");
  return /^[0-9a-f-]{36}$/.test(value) ? value : null;
}

function fieldsFrom(formData: FormData) {
  return {
    date: String(formData.get("date")),
    category: String(formData.get("category")),
    description: String(formData.get("description") ?? "") || null,
    amount: Number(formData.get("amount")),
    item_id: itemIdFrom(formData),
    deductible: parseDeductible(formData.get("deductible")),
  };
}

/** De posten voor de plusknop, met wat de laatste maanden het meest is gebruikt vooraan. */
export async function getQuickOptions(): Promise<QuickOptions> {
  const supabase = await createClient();
  const [sections, items, used] = await Promise.all([
    supabase.from("budget_sections").select("id, label, type, role").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("budget_items").select("id, name, section_id").order("name"),
    supabase.from("unexpected_costs").select("category, item_id").gte("date", addDays(todayISO(), -120)).order("date", { ascending: false }).limit(500),
  ]);
  const error = sections.error ?? items.error ?? used.error;
  if (error) throw new UserError(friendlyError(error));
  return quickOptions(sections.data ?? [], items.data ?? [], used.data ?? []);
}

export async function addUnexpectedCost(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("unexpected_costs").insert({
    ...fieldsFrom(formData),
    kind: formData.get("kind") === "boekje" ? "boekje" : "overig",
    receipt_path: String(formData.get("receipt_path") ?? "") || null,
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/huishoudboekje");
  revalidatePath("/dashboard");
}

export async function updateUnexpectedCost(id: string, formData: FormData) {
  const supabase = await createClient();

  const update: Record<string, unknown> = fieldsFrom(formData);
  const receiptPath = String(formData.get("receipt_path") ?? "");
  if (receiptPath) update.receipt_path = receiptPath;

  const { error } = await supabase.from("unexpected_costs").update(update).eq("id", id);
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/huishoudboekje");
  revalidatePath("/dashboard");
}

export async function deleteUnexpectedCost(id: string) {
  const supabase = await createClient();
  const { data: row } = await supabase.from("unexpected_costs").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("unexpected_costs").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  if (row?.receipt_path) await supabase.storage.from("documenten").remove([row.receipt_path]);

  revalidatePath("/dashboard/huishoudboekje");
  revalidatePath("/dashboard");
}

export async function getReceiptUrls(paths: string[]) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrls(paths, 60 * 5);
  const urls: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
  }
  return urls;
}
