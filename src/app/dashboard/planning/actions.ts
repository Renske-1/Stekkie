"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addTask(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("planning_tasks").insert({
    name: String(formData.get("name")),
    contractor: String(formData.get("contractor") ?? "") || null,
    start_date: String(formData.get("start_date") ?? "") || null,
    end_date: String(formData.get("end_date") ?? "") || null,
    status: String(formData.get("status")),
    notes: String(formData.get("notes") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/planning");
}

export async function updateTask(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("planning_tasks")
    .update({
      name: String(formData.get("name")),
      contractor: String(formData.get("contractor") ?? "") || null,
      start_date: String(formData.get("start_date") ?? "") || null,
      end_date: String(formData.get("end_date") ?? "") || null,
      status: String(formData.get("status")),
      notes: String(formData.get("notes") ?? "") || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/planning");
}

export async function updateTaskStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("planning_tasks").update({ status }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/planning");
  revalidatePath("/dashboard", "layout");
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("planning_tasks").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/planning");
}
