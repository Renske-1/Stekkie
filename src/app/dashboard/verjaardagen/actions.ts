"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { validDayInMonth } from "@/lib/birthdays";

function fieldsFrom(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 80) throw new UserError("Vul een naam in.");

  const month = Number(formData.get("month"));
  const day = Number(formData.get("day"));
  if (!validDayInMonth(month, day)) throw new UserError("Die datum bestaat niet. Controleer de dag en de maand.");

  const yearRaw = String(formData.get("birth_year") ?? "").trim();
  const birth_year = yearRaw === "" ? null : Number(yearRaw);
  if (birth_year !== null && (!Number.isInteger(birth_year) || birth_year < 1900 || birth_year > 2100)) throw new UserError("Het geboortejaar klopt niet.");

  const budgetRaw = String(formData.get("gift_budget") ?? "").trim();
  const gift_budget = budgetRaw === "" ? null : Number(budgetRaw);
  if (gift_budget !== null && !(gift_budget >= 0 && gift_budget < 100000)) throw new UserError("Het cadeaubudget klopt niet.");

  return { name, month, day, birth_year, gift_budget, gift_idea: String(formData.get("gift_idea") ?? "").trim().slice(0, 300) || null };
}

export async function addBirthday(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("birthdays").insert(fieldsFrom(formData));
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/verjaardagen");
  revalidatePath("/dashboard");
}

export async function updateBirthday(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("birthdays").update(fieldsFrom(formData)).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/verjaardagen");
  revalidatePath("/dashboard");
}

export async function deleteBirthday(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("birthdays").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/verjaardagen");
  revalidatePath("/dashboard");
}
