import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/format";
import { weekDates, weekMonday } from "@/lib/meals";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import MealWeek, { type Meal } from "./MealWeek";

export const metadata = { title: "Maaltijden" };

export default async function MaaltijdenPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = typeof params.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.week) ? params.week : todayISO();
  const monday = weekMonday(requested);
  const days = weekDates(monday);

  const supabase = await createClient();
  const { data, error } = await supabase.from("meal_plan").select("date, meal, ingredients").gte("date", days[0]).lte("date", days[6]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.maaltijden}
        color="teal"
        title="Maaltijden"
        subtitle="Wat eten we deze week? Vul per dag een maaltijd in, met de ingrediënten, en zet ze met één klik op de boodschappenlijst."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <MealWeek days={days} meals={(data ?? []) as Meal[]} today={todayISO()} previousWeek={addDays(monday, -7)} nextWeek={addDays(monday, 7)} />
      )}
    </div>
  );
}
