"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

const ASSIGNEES = ["samen", "person1", "person2"];

function fieldsFrom(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new UserError("Vul in wat er moet gebeuren.");
  if (title.length > 200) throw new UserError("De omschrijving is te lang.");
  const assignee = String(formData.get("assignee") ?? "samen");
  if (!ASSIGNEES.includes(assignee)) throw new UserError("Onbekende persoon.");
  const due = String(formData.get("due_date") ?? "");
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new UserError("De datum klopt niet.");
  return { title, assignee, due_date: due || null };
}

export async function addTask(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("household_tasks").insert(fieldsFrom(formData));
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/taken");
}

export async function updateTask(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("household_tasks").update(fieldsFrom(formData)).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/taken");
}

export async function toggleTask(id: string, done: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("household_tasks").update({ done }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/taken");
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("household_tasks").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/taken");
}
