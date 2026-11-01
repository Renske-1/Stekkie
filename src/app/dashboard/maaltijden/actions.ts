"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { newIngredients, parseIngredients } from "@/lib/meals";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Bewaart wat er die dag gegeten wordt. Een lege maaltijd haalt de dag weer leeg. */
export async function saveMeal(formData: FormData) {
  const date = String(formData.get("date") ?? "");
  if (!DATE.test(date)) throw new Error("De datum klopt niet.");
  const meal = String(formData.get("meal") ?? "").trim();
  if (meal.length > 120) throw new Error("De naam van de maaltijd is te lang.");
  const ingredients = String(formData.get("ingredients") ?? "").trim().slice(0, 1000) || null;

  const supabase = await createClient();
  const { error } = meal
    ? await supabase.from("meal_plan").upsert({ date, meal, ingredients }, { onConflict: "user_id,date" })
    : await supabase.from("meal_plan").delete().eq("date", date);
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/maaltijden");
}

/** Zet de ingrediënten van de gekozen dagen op de boodschappenlijst, zonder te dubbelen wat er al op staat. */
export async function addIngredientsToList(dates: string[]) {
  if (!Array.isArray(dates) || dates.length === 0 || dates.length > 31 || dates.some((d) => !DATE.test(d))) throw new Error("Kies minstens één dag.");

  const supabase = await createClient();
  const [{ data: meals, error }, { data: onList }] = await Promise.all([
    supabase.from("meal_plan").select("date, meal, ingredients").in("date", dates).order("date"),
    supabase.from("shopping_items").select("name").eq("list", "boodschappen").eq("done", false),
  ]);
  if (error) throw new Error(friendlyError(error));

  const have = (onList ?? []).map((i) => i.name as string);
  const rows: { name: string; note: string; list: "boodschappen" }[] = [];
  for (const m of meals ?? []) {
    for (const name of newIngredients(parseIngredients(m.ingredients as string | null), [...have, ...rows.map((r) => r.name)])) {
      rows.push({ name, note: m.meal as string, list: "boodschappen" });
    }
  }
  if (rows.length === 0) return { added: 0 };

  const { error: insertError } = await supabase.from("shopping_items").insert(rows);
  if (insertError) throw new Error(friendlyError(insertError));

  revalidatePath("/dashboard/boodschappenlijst");
  revalidatePath("/dashboard/maaltijden");
  return { added: rows.length };
}
