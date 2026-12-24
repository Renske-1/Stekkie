"use server";

import { revalidatePath } from "next/cache";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import { getHouseholdOwnerId } from "@/lib/household";
import { isPotCategory } from "@/lib/pots";
import { createClient } from "@/lib/supabase/server";
import { UserError } from "@/lib/userError";

function parseAmount(value: FormDataEntryValue | null, allowZero: boolean) {
  const amount = Number(String(value ?? "").trim().replace(",", "."));
  if (String(value ?? "").trim() === "" || !Number.isFinite(amount) || amount < 0 || amount >= 1_000_000 || (!allowZero && amount === 0)) throw new UserError("Vul een geldig bedrag in.");
  return Math.round(amount * 100) / 100;
}

/** Begint met bijhouden, of begint opnieuw met een ander bedrag. Wat er eerder is gebeurd telt dan niet meer mee. */
export async function startPot(category: string, formData: FormData) {
  if (!isPotCategory(category)) throw new UserError("Dit potje bestaat niet.");
  const amount = parseAmount(formData.get("amount"), true);
  const supabase = await createClient();
  const owner = await getHouseholdOwnerId(supabase);
  const { error } = await supabase
    .from("reserve_pots")
    .upsert({ user_id: owner, category, start_date: todayISO(), started_at: new Date().toISOString(), start_amount: amount }, { onConflict: "user_id,category" });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function stopPot(category: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("reserve_pots").delete().eq("category", category);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function addPotEntry(category: string, formData: FormData) {
  if (!isPotCategory(category)) throw new UserError("Dit potje bestaat niet.");
  const amount = parseAmount(formData.get("amount"), false);
  const supabase = await createClient();
  const { error } = await supabase.from("reserve_entries").insert({
    category,
    amount: formData.get("type") === "eruit" ? -amount : amount,
    date: todayISO(),
    note: String(formData.get("note") ?? "").trim().slice(0, 120) || null,
  });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function deletePotEntry(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("reserve_entries").delete().eq("id", id).is("month", null);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}
