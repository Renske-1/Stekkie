import { createClient } from "./supabase/server";
import { currentWeekStart, daysBetween } from "./format";

export type Reminder = { id: string; message: string; href: string };

export async function getReminders(): Promise<Reminder[]> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [tasks, wage] = await Promise.all([
    supabase
      .from("planning_tasks")
      .select("id, name, start_date")
      .neq("status", "klaar")
      .not("start_date", "is", null)
      .gte("start_date", today)
      .lte("start_date", in7Days),
    supabase.from("canteen_wages").select("id").eq("week_start", currentWeekStart()).maybeSingle(),
  ]);

  const reminders: Reminder[] = [];

  for (const t of tasks.data ?? []) {
    const dagen = daysBetween(today, t.start_date as string);
    reminders.push({
      id: `planning-${t.id}`,
      message:
        dagen <= 0
          ? `Planning: ${t.name} start vandaag`
          : `Planning: ${t.name} start over ${dagen} ${dagen === 1 ? "dag" : "dagen"}`,
      href: "/dashboard/planning",
    });
  }

  if (!wage.data) {
    reminders.push({
      id: "loon-deze-week",
      message: "Kantineloon van deze week is nog niet ingevuld",
      href: "/dashboard/loon",
    });
  }

  return reminders;
}
