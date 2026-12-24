"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { newIngredients, parseIngredients } from "@/lib/meals";
import { getHouseholdOwnerId } from "@/lib/household";
import { bestMatch, isStore, mealCost, priceItems, sanitizeItems, searchProducts, type GroceryProduct, type MealItem } from "@/lib/groceries";
import { peopleFactor, planWeek, recipeItems, sanitizeRecipe, type Recipe } from "@/lib/recipes";
import { getStoreProducts } from "@/lib/groceryPrices";
import { attempt, type ActionResult } from "@/lib/actionResult";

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
export async function saveMeal(formData: FormData): Promise<ActionResult<void>> {
  return attempt(() => saveMealImpl(formData));
}

async function saveMealImpl(formData: FormData) {
  const date = String(formData.get("date") ?? "");
  if (!DATE.test(date)) throw new UserError("De datum klopt niet.");
  const meal = String(formData.get("meal") ?? "").trim();
  if (meal.length > 120) throw new UserError("De naam van de maaltijd is te lang.");

  let raw: unknown = [];
  try {
    raw = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    throw new UserError("De ingrediënten konden niet worden gelezen.");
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
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/maaltijden");
}

/** Zoekt producten bij de gekozen supermarkt, om bij een ingrediënt een ander product te kiezen. */
export async function searchGroceries(query: string): Promise<ActionResult<GroceryProduct[]>> {
  return attempt(() => searchGroceriesImpl(query));
}

async function searchGroceriesImpl(query: string): Promise<GroceryProduct[]> {
  const q = String(query ?? "").trim().slice(0, 60);
  if (!q) return [];
  const supabase = await createClient();
  const store = await chosenStore(supabase);
  if (!store) throw new UserError("Kies eerst je supermarkt.");
  return searchProducts(await getStoreProducts(store), q, 8);
}

/** Bewaart de supermarkt en het weekbudget voor het weekmenu (voor het hele huishouden). */
export async function saveMealSettings(formData: FormData): Promise<ActionResult<void>> {
  return attempt(() => saveMealSettingsImpl(formData));
}

async function saveMealSettingsImpl(formData: FormData) {
  const store = String(formData.get("store") ?? "");
  if (store && !isStore(store)) throw new UserError("Kies een supermarkt uit de lijst.");
  const budgetText = String(formData.get("budget") ?? "").trim().replace(",", ".");
  const budget = budgetText ? Number(budgetText) : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 10000)) throw new UserError("Vul een geldig bedrag in.");

  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: ownerId,
    meal_store: store || null,
    meal_budget: budget === null ? null : Math.round(budget * 100) / 100,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/maaltijden");
}

/** Zet de ingrediënten van de gekozen dagen op de boodschappenlijst, zonder te dubbelen wat er al op staat. */
export async function addIngredientsToList(dates: string[]) {
  if (!Array.isArray(dates) || dates.length === 0 || dates.length > 31 || dates.some((d) => !DATE.test(d))) throw new UserError("Kies minstens één dag.");

  const supabase = await createClient();
  const [{ data: meals, error }, { data: onList }] = await Promise.all([
    supabase.from("meal_plan").select("date, meal, ingredients").in("date", dates).order("date"),
    supabase.from("shopping_items").select("name").eq("list", "boodschappen").eq("done", false),
  ]);
  if (error) throw new UserError(friendlyError(error));

  const have = (onList ?? []).map((i) => i.name as string);
  const rows: { name: string; note: string; list: "boodschappen" }[] = [];
  for (const m of meals ?? []) {
    for (const name of newIngredients(parseIngredients(m.ingredients as string | null), [...have, ...rows.map((r) => r.name)])) {
      rows.push({ name, note: m.meal as string, list: "boodschappen" });
    }
  }
  if (rows.length === 0) return { added: 0 };

  const { error: insertError } = await supabase.from("shopping_items").insert(rows);
  if (insertError) throw new UserError(friendlyError(insertError));

  revalidatePath("/dashboard/boodschappenlijst");
  revalidatePath("/dashboard/maaltijden");
  return { added: rows.length };
}

/**
 * Vult de lege dagen van een week met recepten uit je receptenboek: zonder je allergieën, liefst met je wensen, en
 * binnen wat er van je weekbudget over is. Dagen waar al iets staat blijven zoals ze zijn.
 */
export async function suggestWeek(dates: string[]): Promise<ActionResult<{ added: number }>> {
  return attempt(() => suggestWeekImpl(dates));
}

async function suggestWeekImpl(dates: string[]) {
  if (!Array.isArray(dates) || dates.length === 0 || dates.length > 7 || dates.some((d) => !DATE.test(d))) throw new UserError("Deze week klopt niet.");

  const supabase = await createClient();
  const [{ data: existing, error }, { data: recipeRows }, { data: settings }] = await Promise.all([
    supabase.from("meal_plan").select("date, meal, ingredients, items").in("date", dates),
    supabase.from("recipes").select("id, name, url, servings, ingredients, labels").limit(300),
    supabase.from("household_settings").select("meal_store, meal_budget, meal_wishes, meal_allergies, meal_people").maybeSingle(),
  ]);
  if (error) throw new UserError(friendlyError(error));

  const recipes = (recipeRows ?? []).map((r) => sanitizeRecipe(r)).filter((r): r is Recipe => r !== null);
  if (recipes.length === 0) throw new UserError("Je receptenboek is nog leeg. Voeg eerst een paar recepten toe bij Recepten.");

  const store = isStore(settings?.meal_store) ? (settings.meal_store as string) : null;
  const products = store ? await getStoreProducts(store) : [];
  const people = typeof settings?.meal_people === "number" ? settings.meal_people : null;
  // Per ingrediënt de verpakking die genoeg is voor het minste geld, voor het aantal personen waarvoor je kookt.
  const itemsFor = (recipe: Recipe) => recipeItems(recipe.ingredients, peopleFactor(recipe.servings, people), products);

  const planned = new Set((existing ?? []).map((m) => m.date as string));
  const empty = dates.filter((d) => !planned.has(d));
  if (empty.length === 0) return { added: 0 };

  const spent = (existing ?? []).reduce((sum, m) => sum + mealCost(priceItems(sanitizeItems(m.items), products)), 0);
  const budget = settings?.meal_budget === null || settings?.meal_budget === undefined ? null : Number(settings.meal_budget);
  const chosen = planWeek(
    recipes.map((recipe) => ({ recipe, cost: mealCost(itemsFor(recipe)) })),
    empty.length,
    {
      allergies: (settings?.meal_allergies as string[] | null) ?? [],
      wishes: (settings?.meal_wishes as string[] | null) ?? [],
      budgetLeft: budget === null ? null : Math.max(0, budget - spent),
    },
  );
  if (chosen.length === 0) throw new UserError("Geen recepten gevonden zonder je allergieën.");

  const rows = chosen.map((recipe, i) => {
    const items = itemsFor(recipe);
    return { date: empty[i], meal: recipe.name.slice(0, 120), ingredients: items.map((it) => it.name).join(", ").slice(0, 1000) || null, items };
  });
  const { error: insertError } = await supabase.from("meal_plan").upsert(rows, { onConflict: "user_id,date" });
  if (insertError) throw new UserError(friendlyError(insertError));

  revalidatePath("/dashboard/maaltijden");
  return { added: rows.length };
}

/**
 * Een recept uit je receptenboek klaarzetten voor een dag: de naam en de ingrediënten om te kopen, omgerekend naar
 * het aantal personen en met de kleinste verpakking die genoeg is bij je supermarkt. Bewaren gebeurt met saveMeal.
 */
export async function recipeForMeal(id: string): Promise<ActionResult<{ name: string; items: MealItem[] }>> {
  return attempt(async () => {
    const supabase = await createClient();
    const [{ data: row, error }, { data: settings }] = await Promise.all([
      supabase.from("recipes").select("id, name, url, servings, ingredients, labels").eq("id", String(id)).maybeSingle(),
      supabase.from("household_settings").select("meal_store, meal_people").maybeSingle(),
    ]);
    if (error) throw new UserError(friendlyError(error));
    const recipe = row ? sanitizeRecipe(row) : null;
    if (!recipe) throw new UserError("Dit recept bestaat niet meer.");
    const store = isStore(settings?.meal_store) ? (settings.meal_store as string) : null;
    const products = store ? await getStoreProducts(store) : [];
    const people = typeof settings?.meal_people === "number" ? settings.meal_people : null;
    return { name: recipe.name.slice(0, 120), items: recipeItems(recipe.ingredients, peopleFactor(recipe.servings, people), products) };
  });
}
