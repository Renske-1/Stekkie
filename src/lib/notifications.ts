import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import { getHouseholdOwnerId } from "./household";
import { addDays, currentWeekStart, daysBetween, shiftMonth, todayISO } from "./format";
import { dueEntriesForMonth } from "./dueDates";
import { weekSummaryMessage } from "./weekSummary";
import { birthdayReminders, type Birthday } from "./birthdays";
import { currentPeriod, dayInPeriod, periodRange, periodTitle } from "./period";
import { getMonthStartDay } from "./monthStart";
import { yearlyMomentReminders } from "./yearlyMoments";
import { filterMuted } from "./reminderPrefs";
import { nextMaintenanceDue } from "./maintenance";
import { occurrencesBetween, shortTime, type AgendaEvent } from "./agenda";
import { fetchVuilnisOphaaldata } from "./vuilnis";
import { contractReminders, type Contract } from "./contracts";
import { vehicleReminders, type Vehicle } from "./vehicles";
import { budgetAlerts, statementAlert } from "./budgetAlerts";
import { monthBudget } from "./huishoudboekje";
import type { ReviewTransaction } from "./review";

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
  // Een maand kan op een andere dag beginnen dan de 1e (Beheer > Maandstart); alles hieronder volgt die periode.
  const startDay = await getMonthStartDay(supabase, ownerId);
  const thisPeriod = currentPeriod(today, startDay);
  const previousMonth = shiftMonth(thisPeriod, -1);
  const previousRange = periodRange(previousMonth, startDay);
  // Alleen in de eerste week van de maand kijken we of er een maandoverzicht van de vorige maand klaarstaat.
  const checkMonthReview = dayInPeriod(today, startDay) <= 7;
  const thisMonthRange = periodRange(thisPeriod, startDay);
  // Op zondag volgt een samenvatting van de komende week.
  const isSunday = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  const weekFrom = addDays(today, 1);
  const weekTo = addDays(today, 7);

  const [tasks, thisWeekIncome, anyIncome, maintenanceTasks, houseSettings, calendarEvents, bankLastMonth, spentLastMonth, noodmapCheck, contracts, sectionRows, itemRows, bankThisMonth, manualThisMonth, lastBank, mutedRow, birthdayRows, lastMeter, weekMeals, weekTasks, vehicleRows] = await Promise.all([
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
    // Nog niet aangemaakt (voor de database-aanpassing)? Dan simpelweg geen contractherinneringen.
    supabase.from("contracts").select("*").eq("user_id", ownerId),
    supabase.from("budget_sections").select("id, label, type, role").eq("user_id", ownerId),
    supabase.from("budget_items").select("id, name, section_id, amount, frequency, months, is_estimate, pay_day").eq("user_id", ownerId),
    supabase.from("bank_transactions").select("date, amount, status, section_id, item_id").eq("user_id", ownerId).gte("date", thisMonthRange.start).lte("date", thisMonthRange.end).limit(2000),
    supabase.from("unexpected_costs").select("date, amount, category, item_id").eq("user_id", ownerId).gte("date", thisMonthRange.start).lte("date", thisMonthRange.end),
    supabase.from("bank_transactions").select("date").eq("user_id", ownerId).order("date", { ascending: false }).limit(1).maybeSingle(),
    // Welke soorten meldingen uit staan (Beheer > Welke meldingen); is de kolom er nog niet, dan staat alles aan.
    supabase.from("household_settings").select("muted_reminders").eq("owner_id", ownerId).maybeSingle(),
    // Nog niet aangemaakt (voor de database-aanpassing)? Dan geen herinneringen daarover.
    supabase.from("birthdays").select("id, name, month, day, birth_year, gift_budget, gift_idea").eq("user_id", ownerId),
    supabase.from("meter_readings").select("date").eq("user_id", ownerId).order("date", { ascending: false }).limit(1).maybeSingle(),
    isSunday
      ? supabase.from("meal_plan").select("date").eq("user_id", ownerId).gte("date", weekFrom).lte("date", weekTo)
      : Promise.resolve({ data: [] as { date: string }[] }),
    isSunday
      ? supabase.from("household_tasks").select("id").eq("user_id", ownerId).eq("done", false).not("due_date", "is", null).lte("due_date", weekTo)
      : Promise.resolve({ data: [] as { id: string }[] }),
    // Nog niet aangemaakt (voor de database-aanpassing)? Dan geen herinneringen over de auto.
    supabase.from("vehicles").select("id, name, license_plate, apk_date, insurer, insurance_renewal, road_tax, notes").eq("user_id", ownerId),
  ]);

  const reminders: Reminder[] = [];

  for (const t of tasks.data ?? []) {
    const dagen = daysBetween(today, t.start_date as string);
    reminders.push({
      id: `planning-${t.id}-${t.start_date}`,
      message:
        dagen <= 0
          ? `Bouwplanning: ${t.name} start vandaag`
          : `Bouwplanning: ${t.name} start over ${dagen} ${dagen === 1 ? "dag" : "dagen"}`,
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
      message: `Maandoverzicht ${periodTitle(previousMonth, startDay).toLowerCase()} staat klaar: zo goed had je het begroot`,
      href: `/dashboard/terugblik?maand=${previousMonth}`,
    });
  }

  // Verjaardagen: twee weken van tevoren en op de dag zelf.
  reminders.push(...birthdayReminders(((birthdayRows.data ?? []) as Birthday[]).map((b) => ({ ...b, gift_budget: b.gift_budget === null ? null : Number(b.gift_budget) })), today));

  // Meterstanden: in de eerste week van de maand, voor wie ze bijhoudt en deze maand nog niets noteerde.
  const lastMeterDate = (lastMeter.data?.date as string | undefined) ?? null;
  if (lastMeterDate && Number(today.slice(8, 10)) <= 7 && lastMeterDate.slice(0, 7) < today.slice(0, 7)) {
    reminders.push({ id: `meter-${today.slice(0, 7)}`, message: "Tijd om je meterstanden op te nemen", href: "/dashboard/energie" });
  }

  // Op zondagochtend: wat er de komende week speelt.
  if (isSunday) {
    const sectionTypes = Object.fromEntries((sectionRows.data ?? []).map((s) => [s.id as string, s.type as string]));
    const budgetItems = (itemRows.data ?? []) as { id: string; name: string; section_id: string; amount: number; frequency: string; months: number[] | null; is_estimate: boolean; pay_day: number | null }[];
    const payments = [
      ...dueEntriesForMonth(budgetItems, sectionTypes, thisPeriod, today, [], startDay),
      ...dueEntriesForMonth(budgetItems, sectionTypes, shiftMonth(thisPeriod, 1), today, [], startDay),
    ].filter((e) => e.kind === "uitgave" && e.date >= weekFrom && e.date <= weekTo);
    const message = weekSummaryMessage({
      events: occurrencesBetween((calendarEvents.data ?? []) as AgendaEvent[], weekFrom, weekTo).length,
      payments: payments.length,
      paymentTotal: payments.reduce((sum, p) => sum + p.amount, 0),
      meals: (weekMeals.data ?? []).length,
      tasks: (weekTasks.data ?? []).length,
    });
    if (message) reminders.push({ id: `week-${weekFrom}`, message, href: "/dashboard" });
  }

  // Vaste momenten in het jaar (zorgverzekering vergelijken, aangifte, toeslagen, enzovoort).
  reminders.push(...yearlyMomentReminders(today));

  // Contracten waarvan de opzegtermijn bijna afloopt.
  reminders.push(...contractReminders((contracts.data ?? []) as Contract[], today));

  // De auto: een maand voor de APK en voor het verlengen van de verzekering.
  reminders.push(...vehicleReminders((vehicleRows.data ?? []) as Vehicle[], today));

  // Een hoofdpost die bijna op is of over het budget gaat (pas vanaf de 5e, want in het begin van de maand zegt dat weinig).
  if (dayInPeriod(today, startDay) >= 5 && (sectionRows.data ?? []).length > 0) {
    const { bars } = monthBudget({
      month: thisPeriod,
      startDay,
      sections: (sectionRows.data ?? []) as { id: string; label: string; type: string; role: string | null }[],
      items: (itemRows.data ?? []) as { section_id: string; amount: number; frequency: string; months: number[] | null; is_estimate: boolean }[],
      transactions: (bankThisMonth.data ?? []) as ReviewTransaction[],
      manual: (manualThisMonth.data ?? []).map((r) => ({ date: r.date as string, amount: Number(r.amount), category: r.category as string, item_id: (r.item_id as string | null) ?? null })),
    });
    reminders.push(...budgetAlerts(bars, thisPeriod));
  }

  // Een herinnering om het bankafschrift in te lezen.
  const statement = statementAlert((lastBank.data?.date as string | undefined) ?? null, today, startDay);
  if (statement) reminders.push(statement);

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

  return filterMuted(reminders, (mutedRow.data?.muted_reminders as string[] | null | undefined) ?? []);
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
