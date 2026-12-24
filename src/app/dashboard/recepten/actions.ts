"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { cleanLabels, splitList } from "@/lib/recipes";
import { fetchRecipe } from "@/lib/recipeFetch";
import { safeHttpUrl } from "@/lib/safeUrl";
import { attempt, type ActionResult } from "@/lib/actionResult";

const MAX_RECIPES = 300;

function done() {
  revalidatePath("/dashboard/recepten");
  revalidatePath("/dashboard/maaltijden");
}

async function checkRoom(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { count } = await supabase.from("recipes").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_RECIPES) throw new UserError(`Je kunt maximaal ${MAX_RECIPES} recepten bewaren.`);
}

/**
 * Leest een recept van een website (via de link) en bewaart het in je receptenboek. Geeft de fout terug in plaats van
 * hem te gooien: in de live versie verbergt Next de tekst van gegooide fouten, en dan ziet de gebruiker alleen een code.
 */
export async function importRecipe(link: string): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  try {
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
    if (error) throw new UserError(friendlyError(error));
    done();
    return { ok: true, name: recipe.name };
  } catch (err) {
    const message = err instanceof Error && err.message ? err.message : "";
    const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      error: timeout
        ? "De website reageerde niet op tijd. Probeer het nog eens, of vul het recept zelf in."
        : message.startsWith("fetch failed") || !message
          ? "Deze website kon niet worden gelezen. Vul het recept hieronder zelf in."
          : message,
    };
  }
}

/** Bewaart een recept dat je zelf invult. */
export async function addRecipe(formData: FormData): Promise<ActionResult<void>> {
  return attempt(() => addRecipeImpl(formData));
}

async function addRecipeImpl(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 120) throw new UserError("Geef het recept een naam (maximaal 120 tekens).");
  const ingredients = String(formData.get("ingredients") ?? "")
    .split(/\n|,/)
    .map((l) => l.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 40);
  if (ingredients.length === 0) throw new UserError("Vul minstens één ingrediënt in.");
  const supabase = await createClient();
  await checkRoom(supabase);
  const link = safeHttpUrl(String(formData.get("url") ?? ""));
  const servings = readPeople(formData.get("servings"), 50);
  const { error } = await supabase.from("recipes").insert({ name, url: link, servings, ingredients, labels: splitList(String(formData.get("labels") ?? "")) });
  if (error) throw new UserError(friendlyError(error));
  done();
}

/** Een aantal personen uit een formulier: leeg wordt null, anders een heel getal van 1 tot `max`. */
function readPeople(value: unknown, max: number): number | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new UserError(`Vul een aantal personen in van 1 tot ${max}.`);
  return n;
}

/** Voor hoeveel personen een recept is (zoals het op de website staat). */
export async function updateRecipeServings(id: string, servings: number): Promise<ActionResult<void>> {
  return attempt(async () => {
    const n = readPeople(servings, 50);
    const supabase = await createClient();
    const { error } = await supabase.from("recipes").update({ servings: n }).eq("id", String(id));
    if (error) throw new UserError(friendlyError(error));
    done();
  });
}

export async function updateRecipeLabels(id: string, labels: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").update({ labels: cleanLabels(splitList(String(labels ?? ""))) }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function deleteRecipe(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}

/** Bewaart de wensen (soorten gerechten) en allergieën van het huishouden. */
export async function saveMealPreferences(formData: FormData): Promise<ActionResult<void>> {
  return attempt(() => saveMealPreferencesImpl(formData));
}

async function saveMealPreferencesImpl(formData: FormData) {
  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: ownerId,
    meal_wishes: splitList(String(formData.get("wishes") ?? "")),
    meal_allergies: splitList(String(formData.get("allergies") ?? "")),
    meal_people: readPeople(formData.get("people"), 20),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));
  done();
}
