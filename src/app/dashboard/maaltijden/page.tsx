import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/format";
import { parseIngredients, weekDates, weekMonday } from "@/lib/meals";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { isStore, mealCost, priceItems, sanitizeItems, storeLabel, type MealItem } from "@/lib/groceries";
import { getStoreProducts } from "@/lib/groceryPrices";
import PageHeader from "@/components/PageHeader";
import MealWeek, { type Meal } from "./MealWeek";
import MealBudget from "./MealBudget";

export const metadata = { title: "Maaltijden" };

export default async function MaaltijdenPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = typeof params.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.week) ? params.week : todayISO();
  const monday = weekMonday(requested);
  const days = weekDates(monday);

  const supabase = await createClient();
  const [{ data, error }, { data: settings }, { data: recipeRows }] = await Promise.all([
    supabase.from("meal_plan").select("date, meal, ingredients, items").gte("date", days[0]).lte("date", days[6]),
    supabase.from("household_settings").select("meal_store, meal_budget").maybeSingle(),
    supabase.from("recipes").select("id, name").order("name").limit(300),
  ]);
  const recipes = (recipeRows ?? []).map((r) => ({ id: r.id as string, name: r.name as string }));

  const store = isStore(settings?.meal_store) ? (settings.meal_store as string) : null;
  const budget = settings?.meal_budget === null || settings?.meal_budget === undefined ? null : Number(settings.meal_budget);
  const products = store ? await getStoreProducts(store) : [];

  // Oudere maaltijden hebben alleen een tekst met ingrediënten; die worden ingrediënten zonder product.
  const meals: Meal[] = (data ?? []).map((row) => {
    const saved = sanitizeItems(row.items);
    const base: MealItem[] = saved.length > 0 ? saved : parseIngredients(row.ingredients as string | null).map((name) => ({ name, qty: 1 }));
    const items = priceItems(base, products);
    return { date: row.date as string, meal: row.meal as string, items, cost: mealCost(items) };
  });
  const weekCost = Math.round(meals.reduce((sum, m) => sum + m.cost, 0) * 100) / 100;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.maaltijden}
        color="teal"
        title="Maaltijden"
        subtitle="Wat eten we deze week? Vul per dag een maaltijd in. Stekkie zoekt de prijzen bij jouw supermarkt en houdt je weekbudget bij."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <>
          <MealBudget store={store} storeName={storeLabel(store)} budget={budget} weekCost={weekCost} pricesFound={products.length > 0} />
          <MealWeek
            days={days}
            meals={meals}
            today={todayISO()}
            previousWeek={addDays(monday, -7)}
            nextWeek={addDays(monday, 7)}
            hasStore={store !== null}
            recipes={recipes}
          />
        </>
      )}
    </div>
  );
}
