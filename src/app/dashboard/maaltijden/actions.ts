"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { newIngredients, parseIngredients } from "@/lib/meals";
import { getHouseholdOwnerId } from "@/lib/household";
import { bestMatch, isStore, sanitizeItems, searchProducts, type GroceryProduct } from "@/lib/groceries";
import { getStoreProducts } from "@/lib/groceryPrices";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** De supermarkt die het huishouden voor het weekmenu heeft gekozen, of null. */
async function chosenStore(supabase: Awaited<ReturnType<typeof createClient>>): Promise<string | null> {
  const { data } = await supabase.from("household_settings").select("meal_store").maybeSingle();
  return isStore(data?.meal_store) ? (data.meal_store as string) : null;
}

/**
 * Bewaart wat er die dag gegeten wordt, met de ingrediënten. Een ingrediënt zonder gekozen product krijgt er zelf een
 * uit de gekozen supermarkt (als die er is). Een lege maaltijd haalt de dag weer leeg.
 */
export async function saveMeal(formData: FormData) {
  const date = String(formData.get("date") ?? "");
  if (!DATE.test(date)) throw new Error("De datum klopt niet.");
  const meal = String(formData.get("meal") ?? "").trim();
  if (meal.length > 120) throw new Error("De naam van de maaltijd is te lang.");

  let raw: unknown = [];
  try {
    raw = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    throw new Error("De ingrediënten konden niet worden gelezen.");
  }

  const supabase = await createClient();
  let items = sanitizeItems(raw);
  const store = await chosenStore(supabase);
  if (store && items.some((i) => !i.link)) {
    const products = await getStoreProducts(store);
    items = items.map((item) => {
      if (item.link) return item;
      const match = bestMatch(products, item.name);
      return match ? { ...item, product: match.name, link: match.link, price: match.price, size: match.size } : item;
    });
  }
  const ingredients = items.map((i) => i.name).join(", ").slice(0, 1000) || null;

  const { error } = meal
    ? await supabase.from("meal_plan").upsert({ date, meal, ingredients, items }, { onConflict: "user_id,date" })
    : await supabase.from("meal_plan").delete().eq("date", date);
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/maaltijden");
}

/** Zoekt producten bij de gekozen supermarkt, om bij een ingrediënt een ander product te kiezen. */
export async function searchGroceries(query: string): Promise<GroceryProduct[]> {
  const q = String(query ?? "").trim().slice(0, 60);
  if (!q) return [];
  const supabase = await createClient();
  const store = await chosenStore(supabase);
  if (!store) throw new Error("Kies eerst je supermarkt.");
  return searchProducts(await getStoreProducts(store), q, 8);
}

/** Bewaart de supermarkt en het weekbudget voor het weekmenu (voor het hele huishouden). */
export async function saveMealSettings(formData: FormData) {
  const store = String(formData.get("store") ?? "");
  if (store && !isStore(store)) throw new Error("Kies een supermarkt uit de lijst.");
  const budgetText = String(formData.get("budget") ?? "").trim().replace(",", ".");
  const budget = budgetText ? Number(budgetText) : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 10000)) throw new Error("Vul een geldig bedrag in.");

  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: ownerId,
    meal_store: store || null,
    meal_budget: budget === null ? null : Math.round(budget * 100) / 100,
    updated_at: new Date().toISOString(),
  });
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
