"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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

  if (error) throw new Error(error.message);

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

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/planning");
  redirect("/dashboard/planning");
}

export async function updateTaskStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("planning_tasks").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/planning");
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("planning_tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/planning");
}
