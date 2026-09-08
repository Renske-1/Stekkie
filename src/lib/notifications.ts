import { createClient } from "./supabase/server";
import { currentWeekStart, daysBetween } from "./format";
import { nextMaintenanceDue } from "./maintenance";
import { fetchVuilnisOphaaldata } from "./vuilnis";

export type Reminder = { id: string; message: string; href: string };

export async function getReminders(): Promise<Reminder[]> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [tasks, thisWeekIncome, anyIncome, maintenanceTasks, houseSettings] = await Promise.all([
    supabase
      .from("planning_tasks")
      .select("id, name, start_date")
      .neq("status", "klaar")
      .not("start_date", "is", null)
      .gte("start_date", today)
      .lte("start_date", in7Days),
    supabase.from("extra_income").select("id").eq("week_start", currentWeekStart()).maybeSingle(),
    supabase.from("extra_income").select("id").limit(1).maybeSingle(),
    supabase.from("maintenance_tasks").select("id, name, frequency_months, last_done"),
    supabase.from("house_settings").select("vuilnis_bagid").maybeSingle(),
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

  // Alleen herinneren als de gebruiker deze functie al eens heeft gebruikt.
  if (anyIncome.data && !thisWeekIncome.data) {
    reminders.push({
      id: "extra-inkomsten-deze-week",
      message: "Extra inkomsten van deze week zijn nog niet ingevuld",
      href: "/dashboard/extra-inkomsten",
    });
  }

  for (const m of maintenanceTasks.data ?? []) {
    const due = nextMaintenanceDue(m.last_done, m.frequency_months);
    const dagen = daysBetween(today, due);
    if (dagen > 30) continue;
    reminders.push({
      id: `onderhoud-${m.id}`,
      message:
        dagen <= 0
          ? `Onderhoud: ${m.name} is aan de beurt`
          : `Onderhoud: ${m.name} is over ${dagen} ${dagen === 1 ? "dag" : "dagen"} aan de beurt`,
      href: "/dashboard/onderhoud",
    });
  }

  // Externe koppeling (Afvalstoffendienst) mag de rest van het belletje niet breken als die faalt.
  if (houseSettings.data?.vuilnis_bagid) {
    try {
      const ophalingen = await fetchVuilnisOphaaldata(houseSettings.data.vuilnis_bagid);
      for (const o of ophalingen) {
        const dagen = daysBetween(today, o.datum);
        if (dagen < 0 || dagen > 1) continue;
        reminders.push({
          id: `vuilnis-${o.afvalstroomId}-${o.datum}`,
          message: dagen === 0 ? `Vuilnis: ${o.label} moet vandaag aan de straat` : `Vuilnis: ${o.label} moet morgen aan de straat`,
          href: "/dashboard/vuilnis",
        });
      }
    } catch {
      // Genegeerd: geen herinnering als de externe afvalkalender niet bereikbaar is.
    }
  }

  return reminders;
}
