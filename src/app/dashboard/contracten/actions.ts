"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { CONTRACT_CATEGORIES } from "@/lib/contracts";

function fieldsFrom(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 120) throw new UserError("Geef het contract een naam.");

  const provider = String(formData.get("provider") ?? "").trim().slice(0, 120) || null;

  const category = String(formData.get("category") ?? "overig");
  if (!Object.hasOwn(CONTRACT_CATEGORIES, category)) throw new UserError("Onbekende soort.");

  const costRaw = String(formData.get("monthly_cost") ?? "").trim();
  const monthly_cost = costRaw === "" ? null : Number(costRaw);
  if (monthly_cost !== null && !(monthly_cost >= 0 && monthly_cost < 1_000_000)) throw new UserError("Het bedrag klopt niet.");

  const end = String(formData.get("end_date") ?? "");
  if (end && !/^\d{4}-\d{2}-\d{2}$/.test(end)) throw new UserError("De einddatum klopt niet.");

  const notice_days = Number(formData.get("notice_days") ?? 30);
  if (!Number.isInteger(notice_days) || notice_days < 0 || notice_days > 365) throw new UserError("De opzegtermijn klopt niet.");

  return {
    name,
    provider,
    category,
    monthly_cost,
    end_date: end || null,
    notice_days,
    auto_renews: formData.has("auto_renews"),
    notes: String(formData.get("notes") ?? "").trim().slice(0, 1000) || null,
  };
}

/** Het bewijs (bonnetje of garantiebewijs) is al rechtstreeks geüpload; hier komt alleen het pad binnen. */
function receiptFrom(formData: FormData) {
  const path = String(formData.get("receipt_path") ?? "");
  return /^[0-9a-f-]{36}\/contracten\/[\w.-]+$/.test(path) ? path : null;
}

export async function addContract(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("contracts").insert({ ...fieldsFrom(formData), receipt_path: receiptFrom(formData) });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/contracten");
}

export async function updateContract(id: string, formData: FormData) {
  const supabase = await createClient();
  const receipt = receiptFrom(formData);
  const { error } = await supabase
    .from("contracts")
    .update({ ...fieldsFrom(formData), ...(receipt ? { receipt_path: receipt } : {}) })
    .eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/contracten");
}

export async function deleteContract(id: string) {
  const supabase = await createClient();
  const { data: row } = await supabase.from("contracts").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("contracts").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  if (row?.receipt_path) await supabase.storage.from("documenten").remove([row.receipt_path]);
  revalidatePath("/dashboard/contracten");
}
