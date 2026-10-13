import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import { getHouseholdOwnerId } from "./household";
import { addDays, currentWeekStart, daysBetween, monthRange, monthTitle, shiftMonth, todayISO } from "./format";
import { nextMaintenanceDue } from "./maintenance";
import { occurrencesBetween, shortTime, type AgendaEvent } from "./agenda";
import { fetchVuilnisOphaaldata } from "./vuilnis";

export type Reminder = {
  id: string;
  message: string;
  href: string;
  /** Aanwezig als deze herinnering direct vanuit het belletje op "Gereed" gezet kan worden. */
  kind?: "planning" | "onderhoud";
  entityId?: string;
};

/**
 * Berekent de herinneringen voor één specifieke gebruiker. Filtert overal expliciet op user_id
 * i.p.v. te leunen op RLS, zodat dit ook werkt met een service-role-client (die RLS negeert) —
 * nodig voor de pushmeldingen-cronjob, die geen ingelogde gebruiker heeft.
 */
export async function computeRemindersForUser(supabase: SupabaseClient, ownerId: string): Promise<Reminder[]> {
  const today = todayISO();
  const in7Days = addDays(today, 7);
  const weekStart = currentWeekStart();
  const previousMonth = shiftMonth(today.slice(0, 7), -1);
  const previousRange = monthRange(previousMonth);
  // Alleen in de eerste week van de maand kijken we of er een maandoverzicht van de vorige maand klaarstaat.
  const checkMonthReview = Number(today.slice(8, 10)) <= 7;

  const [tasks, thisWeekIncome, anyIncome, maintenanceTasks, houseSettings, calendarEvents, bankLastMonth, spentLastMonth, noodmapCheck] = await Promise.all([
    supabase
      .from("planning_tasks")
      .select("id, name, start_date")
      .eq("user_id", ownerId)
      .neq("status", "klaar")
      .not("start_date", "is", null)
      .gte("start_date", today)
      .lte("start_date", in7Days),
    supabase.from("extra_income").select("id").eq("user_id", ownerId).eq("week_start", weekStart).maybeSingle(),
    supabase.from("extra_income").select("id").eq("user_id", ownerId).limit(1).maybeSingle(),
    supabase.from("maintenance_tasks").select("id, name, frequency_months, last_done").eq("user_id", ownerId),
    supabase.from("household_settings").select("vuilnis_bagid").eq("owner_id", ownerId).maybeSingle(),
    supabase.from("calendar_events").select("*").eq("user_id", ownerId).limit(1000),
    checkMonthReview
      ? supabase.from("bank_transactions").select("id").eq("user_id", ownerId).gte("date", previousRange.start).lte("date", previousRange.end).limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
    checkMonthReview
      ? supabase.from("unexpected_costs").select("id").eq("user_id", ownerId).gte("date", previousRange.start).lte("date", previousRange.end).limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
    supabase.from("noodmap_items").select("fields").eq("user_id", ownerId).eq("block", "controle").limit(1).maybeSingle(),
  ]);

  const reminders: Reminder[] = [];

  for (const t of tasks.data ?? []) {
    const dagen = daysBetween(today, t.start_date as string);
    reminders.push({
      id: `planning-${t.id}-${t.start_date}`,
      message:
        dagen <= 0
          ? `Planning: ${t.name} start vandaag`
          : `Planning: ${t.name} start over ${dagen} ${dagen === 1 ? "dag" : "dagen"}`,
      href: "/dashboard/planning",
      kind: "planning",
      entityId: t.id as string,
    });
  }

  // Afspraken van vandaag en morgen uit de gedeelde agenda.
  const tomorrow = addDays(today, 1);
  for (const o of occurrencesBetween((calendarEvents.data ?? []) as AgendaEvent[], today, tomorrow)) {
    const dag = o.date === today ? "vandaag" : "morgen";
    const tijd = !o.event.all_day && o.event.start_time ? ` om ${shortTime(o.event.start_time)}` : "";
    reminders.push({
      id: `agenda-${o.event.id}-${o.date}`,
      message: `Agenda: ${o.event.title} ${dag}${tijd}`,
      href: `/dashboard/agenda?maand=${o.date.slice(0, 7)}`,
    });
  }

  // Het maandoverzicht van de vorige maand: wat je begrootte tegenover wat je uitgaf.
  if ((bankLastMonth.data ?? []).length > 0 || (spentLastMonth.data ?? []).length > 0) {
    reminders.push({
      id: `maandoverzicht-${previousMonth}`,
      message: `Maandoverzicht ${monthTitle(previousMonth).toLowerCase()} staat klaar: zo goed had je het begroot`,
      href: `/dashboard/terugblik?maand=${previousMonth}`,
    });
  }

  // De jaarlijkse controle van de noodmap: vanaf twee weken voor de ingevulde datum.
  const nextCheck = (noodmapCheck.data?.fields as Record<string, string> | undefined)?.volgende_controle;
  if (nextCheck && /^\d{4}-\d{2}-\d{2}$/.test(nextCheck)) {
    const dagen = daysBetween(today, nextCheck);
    if (dagen <= 14) {
      reminders.push({
        id: `noodmap-controle-${nextCheck}`,
        message: dagen <= 0 ? "Noodmap: tijd voor de jaarlijkse controle" : `Noodmap: jaarlijkse controle over ${dagen} ${dagen === 1 ? "dag" : "dagen"}`,
        href: "/dashboard/noodmap/controle",
      });
    }
  }

  // Alleen herinneren als de gebruiker deze functie al eens heeft gebruikt.
  if (anyIncome.data && !thisWeekIncome.data) {
    reminders.push({
      id: `extra-inkomsten-${weekStart}`,
      message: "Extra inkomsten van deze week zijn nog niet ingevuld",
      href: "/dashboard/extra-inkomsten",
    });
  }

  for (const m of maintenanceTasks.data ?? []) {
    const due = nextMaintenanceDue(m.last_done, m.frequency_months);
    const dagen = daysBetween(today, due);
    if (dagen > 30) continue;
    reminders.push({
      id: `onderhoud-${m.id}-${due}`,
      message:
        dagen <= 0
          ? `Onderhoud: ${m.name} is aan de beurt`
          : `Onderhoud: ${m.name} is over ${dagen} ${dagen === 1 ? "dag" : "dagen"} aan de beurt`,
      href: "/dashboard/onderhoud",
      kind: "onderhoud",
      entityId: m.id as string,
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

/** Reminder-id's die deze gebruiker als "gezien" heeft gemarkeerd op de Meldingen-pagina. */
export async function getSeenReminderIds(supabase: SupabaseClient, userId: string): Promise<Set<string>> {
  const { data } = await supabase.from("seen_notifications").select("reminder_id").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.reminder_id as string));
}

/** Voor het belletje: alleen nog-niet-geziene herinneringen. */
export async function getReminders(): Promise<Reminder[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const [reminders, seenIds] = await Promise.all([
    getHouseholdOwnerId(supabase).then((ownerId) => computeRemindersForUser(supabase, ownerId)),
    getSeenReminderIds(supabase, user.id),
  ]);

  return reminders.filter((r) => !seenIds.has(r.id));
}
