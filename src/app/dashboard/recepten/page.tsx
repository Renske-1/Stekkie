import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { isStore, mealCost, priceItems, storeLabel } from "@/lib/groceries";
import { getStoreProducts } from "@/lib/groceryPrices";
import { allergiesIn, packsFor, sanitizeRecipe, shoppingNames, type Recipe } from "@/lib/recipes";
import PageHeader from "@/components/PageHeader";
import RecipeBook from "./RecipeBook";

export const metadata = { title: "Recepten" };

export default async function ReceptenPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: settings }] = await Promise.all([
    supabase.from("recipes").select("id, name, url, servings, ingredients, labels").order("name").limit(300),
    supabase.from("household_settings").select("meal_store, meal_wishes, meal_allergies, meal_people").maybeSingle(),
  ]);

  const store = isStore(settings?.meal_store) ? (settings.meal_store as string) : null;
  const products = store ? await getStoreProducts(store) : [];
  const allergies = (settings?.meal_allergies as string[] | null) ?? [];
  const wishes = (settings?.meal_wishes as string[] | null) ?? [];
  const people = typeof settings?.meal_people === "number" ? settings.meal_people : null;
  const recipes = (data ?? []).map((row) => sanitizeRecipe(row)).filter((r): r is Recipe => r !== null);
  const rows = recipes.map((recipe) => ({
    recipe,
    cost: store ? mealCost(priceItems(shoppingNames(recipe.ingredients).map((name) => ({ name, qty: packsFor(recipe.servings, people) })), products)) : null,
    allergies: allergiesIn(recipe.ingredients, allergies),
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.recepten}
        color="gold"
        title="Recepten"
        subtitle="Je eigen receptenboek. Plak de link van een recept dat je lekker vindt; Stekkie gebruikt je recepten om een weekmenu voor te stellen."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <RecipeBook rows={rows} wishes={wishes} allergies={allergies} people={people} storeName={storeLabel(store)} />
      )}
    </div>
  );
}
