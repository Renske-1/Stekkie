"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { cleanLabels, splitList } from "@/lib/recipes";
import { fetchRecipe } from "@/lib/recipeFetch";

const MAX_RECIPES = 300;

function done() {
  revalidatePath("/dashboard/recepten");
  revalidatePath("/dashboard/maaltijden");
}

async function checkRoom(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { count } = await supabase.from("recipes").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_RECIPES) throw new Error(`Je kunt maximaal ${MAX_RECIPES} recepten bewaren.`);
}

/** Leest een recept van een website (via de link) en bewaart het in je receptenboek. */
export async function importRecipe(link: string) {
  const supabase = await createClient();
  await checkRoom(supabase);
  const { url, recipe } = await fetchRecipe(String(link ?? ""));
  const { error } = await supabase.from("recipes").insert({
    name: recipe.name,
    url,
    servings: recipe.servings,
    ingredients: recipe.ingredients,
    labels: recipe.labels,
  });
  if (error) throw new Error(friendlyError(error));
  done();
  return { name: recipe.name };
}

/** Bewaart een recept dat je zelf invult. */
export async function addRecipe(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 120) throw new Error("Geef het recept een naam (maximaal 120 tekens).");
  const ingredients = String(formData.get("ingredients") ?? "")
    .split(/\n|,/)
    .map((l) => l.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 40);
  if (ingredients.length === 0) throw new Error("Vul minstens één ingrediënt in.");
  const supabase = await createClient();
  await checkRoom(supabase);
  const { error } = await supabase.from("recipes").insert({ name, ingredients, labels: splitList(String(formData.get("labels") ?? "")) });
  if (error) throw new Error(friendlyError(error));
  done();
}

export async function updateRecipeLabels(id: string, labels: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").update({ labels: cleanLabels(splitList(String(labels ?? ""))) }).eq("id", id);
  if (error) throw new Error(friendlyError(error));
  done();
}

export async function deleteRecipe(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  done();
}

/** Bewaart de wensen (soorten gerechten) en allergieën van het huishouden. */
export async function saveMealPreferences(formData: FormData) {
  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: ownerId,
    meal_wishes: splitList(String(formData.get("wishes") ?? "")),
    meal_allergies: splitList(String(formData.get("allergies") ?? "")),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(friendlyError(error));
  done();
}
