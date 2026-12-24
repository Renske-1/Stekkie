"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";

export async function addMaintenanceTask(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("maintenance_tasks").insert({
    name: String(formData.get("name")),
    frequency_months: Number(formData.get("frequency_months") ?? 12),
    last_done: String(formData.get("last_done") ?? "") || null,
    note: String(formData.get("note") ?? "").trim() || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/onderhoud");
}

export async function updateMaintenanceTask(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("maintenance_tasks")
    .update({
      name: String(formData.get("name")),
      frequency_months: Number(formData.get("frequency_months") ?? 12),
      last_done: String(formData.get("last_done") ?? "") || null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/onderhoud");
}

export async function markMaintenanceDoneToday(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("maintenance_tasks")
    .update({ last_done: todayISO() })
    .eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/onderhoud");
  revalidatePath("/dashboard", "layout");
}

export async function deleteMaintenanceTask(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("maintenance_tasks").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/onderhoud");
}
