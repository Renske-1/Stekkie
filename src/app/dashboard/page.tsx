import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addDays, daysBetween, formatCurrency, formatDate, monthYearShort, shiftMonth, todayISO } from "@/lib/format";
import { currentPeriod, dayInPeriod, daysInPeriod, periodRange, periodText } from "@/lib/period";
import { dailyAllowance } from "@/lib/allowance";
import { sanitizeLayout, visibleBlocks } from "@/lib/overviewLayout";
import { getMonthStartDay } from "@/lib/monthStart";
import { loadClosing } from "@/lib/closingData";
import ClosingCard from "./ClosingCard";
import { isBufferSection, isMaintenanceSection, isRealExpense, plannedInMonth, SECTION_PALETTE, type BudgetSectionRow } from "@/lib/budget";
import { knownSavingsBalanceSeries } from "@/lib/savings";
import { computeReview, planProgress, type ReviewTransaction } from "@/lib/review";
import Card from "@/components/ui/Card";
import DonutChart from "@/components/charts/DonutChart";
import LineChart from "@/components/charts/LineChart";
import { getOverviewPhotoUrl } from "./actions";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import GettingStartedCard from "@/components/GettingStartedCard";
import SoonCard, { type SoonItem } from "@/components/SoonCard";
import { allStepsDone, gettingStartedSteps } from "@/lib/gettingStarted";
import { dueEntriesForMonth } from "@/lib/dueDates";
import { upcomingBirthdays, type Birthday } from "@/lib/birthdays";
import { occurrencesBetween, shortTime, type AgendaEvent } from "@/lib/agenda";
import { hasVerifiedFactor } from "@/lib/mfa";
import MoveInDateForm from "./MoveInDateForm";
import { AddUnexpectedCostForm } from "./huishoudboekje/CostForms";
import { expenseCategoriesFrom, expensePostsFrom } from "@/lib/expenseCategories";
import MonthProgressCard from "./MonthProgressCard";
import { NAV_ICON_PATHS } from "@/lib/navigation";

export const metadata = { title: "Overzicht" };

/** "Goedemorgen", "Goedemiddag", "Goedenavond" of "Goedenacht" naar de tijd in Nederland. */
function greeting() {
  const hour = Number(new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Amsterdam" }).format(new Date()));
  if (hour < 6) return "Goedenacht";
  if (hour < 12) return "Goedemorgen";
  if (hour < 18) return "Goedemiddag";
  return "Goedenavond";
}

function todayLabel() {
  return new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }).format(new Date());
}

export default async function OverzichtPage() {
  const supabase = await createClient();

  const startDay = await getMonthStartDay(supabase);
  const thisPeriod = currentPeriod(todayISO(), startDay);
  const closing = await loadClosing(supabase, thisPeriod, startDay, todayISO());
  const { start: monthStart, end: monthEnd } = periodRange(thisPeriod, startDay);
  const [
    buildCosts,
    purchases,
    gifts,
    savingsGoals,
    houseSettings,
    householdSettings,
    budgetItems,
    budgetSections,
    unexpectedCosts,
    bankThisMonth,
    bankCount,
    calendarEvents,
    feedCount,
    authUser,
    mealToday,
    tasksSoon,
    birthdaysAll,
    overviewLayout,
  ] =
    await Promise.all([
      supabase.from("build_costs").select("amount"),
      supabase.from("purchases").select("amount_now"),
      supabase.from("gifts").select("amount, status"),
      supabase.from("savings_goals").select("month, end_balance").order("month", { ascending: true }),
      supabase.from("house_settings").select("welcome_dismissed, renovation_mode, lock_code_hash, modules_chosen").maybeSingle(),
      supabase.from("household_settings").select("move_in_date, overview_photo_path").maybeSingle(),
      supabase.from("budget_items").select("id, name, section_id, amount, frequency, months, is_estimate, pay_day"),
      supabase.from("budget_sections").select("*").order("sort_order").order("created_at", { ascending: true }),
      supabase.from("unexpected_costs").select("date, amount, category, kind").gte("date", monthStart).lte("date", monthEnd),
      supabase
        .from("bank_transactions")
        .select("date, amount, status, section_id, item_id")
        .gte("date", monthStart)
        .lte("date", monthEnd)
        .limit(1000),
      supabase.from("bank_transactions").select("id", { count: "exact", head: true }),
      supabase.from("calendar_events").select("*").limit(1000),
      supabase.from("calendar_feeds").select("id", { count: "exact", head: true }),
      supabase.auth.getUser(),
      supabase.from("meal_plan").select("date, meal").eq("date", todayISO()),
      supabase.from("household_tasks").select("id, title, due_date").eq("done", false).not("due_date", "is", null).lte("due_date", addDays(todayISO(), 7)),
      supabase.from("birthdays").select("id, name, month, day, birth_year, gift_budget, gift_idea"),
      // Nog niet aangemaakt (voor de database-aanpassing)? Dan is het gewoon de standaardindeling.
      supabase.from("house_settings").select("overview_layout").maybeSingle(),
    ]);

  const onvoorzienDezeMaand = (unexpectedCosts.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0);

  // De eerste stappen en wat er de komende dagen aan de beurt is.
  const todayStr = todayISO();
  const startedSteps = gettingStartedSteps({
    modulesChosen: !!houseSettings.data?.modules_chosen,
    budgetItems: (budgetItems.data ?? []).length,
    bankTransactions: bankCount.count ?? 0,
    agendaItems: (calendarEvents.data ?? []).length + (feedCount.count ?? 0),
    twoFactor: hasVerifiedFactor(authUser.data.user?.factors),
    lockCode: !!houseSettings.data?.lock_code_hash,
  });
  const showGettingStarted = !allStepsDone(startedSteps);

  const soonEnd = addDays(todayStr, 10);
  const sectionTypes = Object.fromEntries(((budgetSections.data ?? []) as BudgetSectionRow[]).map((s) => [s.id, s.type]));
  const dueItems = (budgetItems.data ?? []) as { id: string; name: string; section_id: string; amount: number; frequency: string; months: number[] | null; is_estimate: boolean; pay_day: number | null }[];
  const bankLines = ((bankThisMonth.data ?? []) as { date: string; amount: number | string; item_id: string | null }[]).map((b) => ({ date: b.date, amount: Number(b.amount), item_id: b.item_id }));
  const soonItems: SoonItem[] = [
    ...dueEntriesForMonth(dueItems, sectionTypes, thisPeriod, todayStr, bankLines, startDay),
    ...dueEntriesForMonth(dueItems, sectionTypes, shiftMonth(thisPeriod, 1), todayStr, [], startDay),
  ]
    .filter((e) => e.status === "komt" && e.date >= todayStr && e.date <= soonEnd)
    .map((e) => ({ key: `vast-${e.id}-${e.date}`, date: e.date, title: e.name, amount: e.amount, income: e.kind === "inkomst", href: "/dashboard/huishoudboekje", kind: "vast" as const }));
  for (const o of occurrencesBetween((calendarEvents.data ?? []) as AgendaEvent[], todayStr, addDays(todayStr, 7)).slice(0, 5)) {
    const time = !o.event.all_day && o.event.start_time ? ` ${shortTime(o.event.start_time)}` : "";
    soonItems.push({ key: `agenda-${o.event.id}-${o.date}`, date: o.date, title: `${o.event.title}${time}`, href: `/dashboard/agenda?maand=${o.date.slice(0, 7)}`, kind: "agenda" });
  }
  for (const m of mealToday.data ?? []) {
    soonItems.push({ key: `maaltijd-${m.date}`, date: m.date as string, title: m.meal as string, href: "/dashboard/maaltijden", kind: "maaltijd" });
  }
  for (const t of tasksSoon.data ?? []) {
    const due = t.due_date as string;
    soonItems.push({ key: `taak-${t.id}`, date: due < todayStr ? todayStr : due, title: t.title as string, late: due < todayStr, href: "/dashboard/taken", kind: "taak" });
  }
  for (const b of upcomingBirthdays((birthdaysAll.data ?? []) as Birthday[], todayStr)) {
    if (b.daysUntil > 10) continue;
    soonItems.push({ key: `jarig-${b.id}-${b.next}`, date: b.next, title: b.turning ? `${b.name} (wordt ${b.turning})` : b.name, href: "/dashboard/verjaardagen", kind: "verjaardag" });
  }
  soonItems.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

  const overviewPhotoUrl = await getOverviewPhotoUrl(householdSettings.data?.overview_photo_path ?? null);

  const sections = (budgetSections.data ?? []) as BudgetSectionRow[];
  const sectionById = new Map(sections.map((s) => [s.id, s]));

  // Schattingen tellen bewust niet mee — zelfde regel als Vast budget, zodat de twee
  // pagina's geen tegenstrijdige cijfers tonen.
  // Posten die alleen in bepaalde maanden tellen (bijv. kinderbijslag) tellen alleen mee in de lopende maand als die erbij hoort.
  const monthNumber = Number(thisPeriod.slice(5));
  const monthlyForSection = (predicate: (section: BudgetSectionRow | undefined) => boolean) =>
    (budgetItems.data ?? [])
      .filter((item) => !item.is_estimate && predicate(sectionById.get(item.section_id)))
      .reduce((sum, item) => sum + plannedInMonth(item, monthNumber), 0);

  const lastenSecties = sections.filter((s) => s.type === "uitgaven" && s.role !== "sparen");
  const lastenPerSectie = lastenSecties
    .map((section, i) => ({
      label: section.label,
      value: monthlyForSection((s) => s?.id === section.id),
      color: SECTION_PALETTE[i % SECTION_PALETTE.length],
    }))
    .filter((s) => s.value > 0);

  const totaalInkomenPerMaand = monthlyForSection((s) => s?.type === "inkomsten");
  const totaalSparenPerMaand = monthlyForSection((s) => s?.role === "sparen");
  const echteUitgavenPerMaand = monthlyForSection(isRealExpense);
  const bufferPerMaand = monthlyForSection(isBufferSection);
  const onderhoudPerMaand = monthlyForSection(isMaintenanceSection);
  const heeftBuffer = sections.some(isBufferSection);
  const heeftOnderhoud = sections.some(isMaintenanceSection);
  const totaalUitgavenPerMaand = echteUitgavenPerMaand + onderhoudPerMaand + bufferPerMaand;
  const saldoPerMaand = totaalInkomenPerMaand - totaalSparenPerMaand - totaalUitgavenPerMaand;
  // Lopende maand volgens de ingelezen afschriften, naast het plan. Alleen tonen als er iets is ingelezen.
  const plannedMonthlyBySection: Record<string, number> = {};
  for (const item of budgetItems.data ?? []) {
    if (item.is_estimate) continue;
    plannedMonthlyBySection[item.section_id] =
      (plannedMonthlyBySection[item.section_id] ?? 0) + plannedInMonth(item, monthNumber);
  }
  const monthReview = computeReview({
    period: thisPeriod,
    startDay,
    transactions: (bankThisMonth.data ?? []) as ReviewTransaction[],
    sections: sections.map((s) => ({ id: s.id, label: s.label, type: s.type })),
    plannedMonthlyBySection,
    manualUnexpected: (unexpectedCosts.data ?? []).map((r) => ({ date: r.date as string, amount: Number(r.amount), category: r.category as string })),
  });
  const savingsSpent = monthReview.categories
    .filter((c) => sectionById.get(c.sectionId)?.role === "sparen")
    .reduce((sum, c) => sum + c.actual, 0);
  const spentThisMonth = monthReview.spent - savingsSpent;
  const todayDate = todayISO();
  const monthProgress = planProgress(
    spentThisMonth,
    totaalUitgavenPerMaand,
    dayInPeriod(todayDate, startDay),
    daysInPeriod(thisPeriod, startDay),
  );

  const totaalWonenPerMaand = monthlyForSection((s) => s?.role === "wonen");
  const woonlastenQuote = totaalInkomenPerMaand > 0 ? (totaalWonenPerMaand / totaalInkomenPerMaand) * 100 : null;
  const woonlastenVerdict =
    woonlastenQuote == null
      ? null
      : woonlastenQuote < 30
        ? { label: "Gezond", color: "text-[var(--huis-groen)]" }
        : woonlastenQuote < 40
          ? { label: "Let op", color: "text-yellow-600" }
          : { label: "Hoog", color: "text-danger" };

  const spaarsaldoTrend = knownSavingsBalanceSeries(savingsGoals.data ?? []).map((p) => ({
    label: monthYearShort(p.month),
    value: p.balance,
  }));

  const totaalBouwkosten =
    (buildCosts.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0) +
    (purchases.data ?? []).reduce((sum, r) => sum + Number(r.amount_now), 0);

  const schenkingenOntvangen = (gifts.data ?? [])
    .filter((g) => g.status === "ontvangen")
    .reduce((sum, g) => sum + Number(g.amount), 0);

  const goals = savingsGoals.data ?? [];
  const laatstBekend = [...goals].reverse().find((g) => g.end_balance != null);
  const spaargeld = laatstBekend ? Number(laatstBekend.end_balance) : 0;

  const beschikbaar = spaargeld + schenkingenOntvangen;
  const verschil = beschikbaar - totaalBouwkosten;

  const renovationMode = houseSettings.data?.renovation_mode ?? false;
  const moveInDate = householdSettings.data?.move_in_date ?? null;
  const vandaag = todayISO();
  const eersteMaand = goals[0]?.month ?? vandaag;
  const dagenTotVerhuizing = moveInDate ? daysBetween(vandaag, moveInDate) : null;
  const voortgang = moveInDate
    ? Math.min(100, Math.max(0, (daysBetween(eersteMaand, vandaag) / daysBetween(eersteMaand, moveInDate)) * 100))
    : 0;

  const layout = sanitizeLayout(overviewLayout.data?.overview_layout);

  const blocks: Record<string, ReactNode> = {
    snel: (
      <AddUnexpectedCostForm
        categories={expenseCategoriesFrom(sections)}
        posts={expensePostsFrom(
          sections,
          (budgetItems.data ?? []).map((i) => ({ id: i.id as string, name: i.name as string, section_id: i.section_id as string })),
        )}
      />
    ),
    afsluiting: closing && <ClosingCard closing={closing} />,
    binnenkort: (
      <SoonCard items={soonItems} today={todayStr} />
    ),
    cijfers: (
      <StatGrid columns={heeftBuffer && heeftOnderhoud ? 3 : heeftBuffer || heeftOnderhoud ? 5 : 4}>
        <StatCard label="Inkomen / maand" value={formatCurrency(totaalInkomenPerMaand)} tone="positive" />
        <StatCard label="Sparen / maand" value={formatCurrency(totaalSparenPerMaand)} tone="positive" />
        <StatCard label={heeftBuffer || heeftOnderhoud ? "Echte uitgaven / maand" : "Uitgaven / maand"} value={formatCurrency(echteUitgavenPerMaand)} />
        {heeftOnderhoud && <StatCard label="Onderhoud / maand" value={formatCurrency(onderhoudPerMaand)} />}
        {heeftBuffer && <StatCard label="Buffer / maand" value={formatCurrency(bufferPerMaand)} tone="muted" />}
        <StatCard
          label={`${saldoPerMaand >= 0 ? "Overschot" : "Tekort"} / maand`}
          value={formatCurrency(Math.abs(saldoPerMaand))}
          tone={saldoPerMaand >= 0 ? "positive" : "negative"}
        />
      </StatGrid>
    ),
    maand: (monthReview.monthsWithData > 0 || onvoorzienDezeMaand > 0) && (
        <MonthProgressCard
          month={thisPeriod}
          range={periodText(thisPeriod, startDay)}
          income={monthReview.income}
          spent={spentThisMonth}
          planned={totaalUitgavenPerMaand}
          progress={monthProgress}
          allowance={dailyAllowance(monthProgress.remaining, todayDate, thisPeriod, startDay)}
          unsortedCount={monthReview.unsortedCount}
        />
      ),
    woonlasten: (
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-foreground">Woonlastencheck</h2>
            <p className="text-xs text-muted">Wonen (hypotheek, energie, gemeentelijke lasten) t.o.v. inkomen.</p>
          </div>
          {woonlastenVerdict && (
            <span className={`shrink-0 text-lg font-semibold ${woonlastenVerdict.color}`}>
              {Math.round(woonlastenQuote!)}% <span className="text-sm font-normal">— {woonlastenVerdict.label}</span>
            </span>
          )}
        </div>
        {woonlastenQuote == null && (
          <p className="mt-2 text-sm text-muted">
            Vul zowel Inkomen als Wonen in bij{" "}
            <Link href="/dashboard/budget" className="underline hover:text-[var(--huis-accent)]">
              Vast budget
            </Link>{" "}
            om dit te zien.
          </p>
        )}
        {woonlastenVerdict && (
          <p className="mt-2 text-xs text-muted">
            Vuistregel: onder 30% is gezond, 30–40% is aandachtspunt, boven 40% is hoog.
          </p>
        )}
      </Card>
    ),
    grafieken: (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm font-medium text-foreground">Vaste lasten per categorie</h2>
          {lastenPerSectie.length > 0 ? (
            <DonutChart data={lastenPerSectie} />
          ) : (
            <p className="text-sm text-muted">
              Nog geen posten in{" "}
              <Link href="/dashboard/budget" className="underline hover:text-[var(--huis-accent)]">
                Vast budget
              </Link>
              .
            </p>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 text-sm font-medium text-foreground">Spaarsaldo per maand</h2>
          <LineChart data={spaarsaldoTrend} formatValue={formatCurrency} />
        </Card>
      </div>
    ),
    bouw: renovationMode ? (

        <>
      <div>
        <h2 className="text-lg font-semibold text-foreground">Bouw &amp; verhuizing</h2>
        <p className="text-sm text-muted">Extra: alleen relevant zolang je aan het (ver)bouwen of verhuizen bent.</p>
      </div>

      <StatGrid columns={3}>
        <StatCard
          label="Totale bouwkosten tot nu toe"
          value={formatCurrency(totaalBouwkosten)}
          hint={
            <>
              <Link href="/dashboard/kosten" className="underline hover:text-[var(--huis-accent)]">
                Bouwkosten
              </Link>{" "}
              +{" "}
              <Link href="/dashboard/aankopen" className="underline hover:text-[var(--huis-accent)]">
                inrichting (nu)
              </Link>
            </>
          }
        />
        <StatCard
          label="Beschikbaar"
          value={formatCurrency(beschikbaar)}
          tone="positive"
          hint={
            <>
              <Link href="/dashboard/sparen" className="underline hover:text-[var(--huis-accent)]">
                Spaargeld
              </Link>{" "}
              +{" "}
              <Link href="/dashboard/schenkingen" className="underline hover:text-[var(--huis-accent)]">
                ontvangen schenkingen
              </Link>
            </>
          }
        />
        <StatCard
          label={verschil >= 0 ? "Overschot" : "Tekort"}
          value={formatCurrency(Math.abs(verschil))}
          tone={verschil >= 0 ? "positive" : "negative"}
          hint="Beschikbaar minus kosten tot nu toe"
        />
      </StatGrid>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-foreground">Verhuizing</h2>
          <MoveInDateForm moveInDate={moveInDate} />
        </div>

        {moveInDate ? (
          <>
            <p className="mb-2 text-sm text-muted">
              {dagenTotVerhuizing !== null && dagenTotVerhuizing >= 0
                ? `Nog ${dagenTotVerhuizing} dagen tot ${formatDate(moveInDate)}`
                : `Verhuisdatum was op ${formatDate(moveInDate)}`}
            </p>
            <div className="h-3 w-full rounded-full bg-black/10">
              <div
                className="h-3 rounded-full bg-[var(--huis-accent)] transition-all"
                style={{ width: `${voortgang}%` }}
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">
            Vul een verwachte verhuisdatum in om de voortgang te zien.
          </p>
        )}
      </Card>
        </>
      
    ) : null,
  };

  return (
    <div className="flex flex-col gap-8">
      {overviewPhotoUrl ? (
        <div className="relative h-48 overflow-hidden rounded-xl shadow-sm sm:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={overviewPhotoUrl} alt="Foto op Overzicht" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute bottom-0 left-0 p-5">
            <h1 className="text-2xl font-semibold text-white">Overzicht</h1>
            <p className="text-sm text-white/80">Inkomen, uitgaven en sparen in één oogopslag.</p>
          </div>
        </div>
      ) : (
        <PageHeader
          icon={NAV_ICON_PATHS.overzicht}
          color="accent"
          title="Overzicht"
          subtitle={`${greeting()} — ${todayLabel()}. Inkomen, uitgaven en sparen in één oogopslag.`}
        />
      )}

      {showGettingStarted && <GettingStartedCard steps={startedSteps} />}

      {visibleBlocks(layout).map((key) => (
        <Fragment key={key}>{blocks[key]}</Fragment>
      ))}

      <p className="text-center text-xs text-muted">
        <Link href="/dashboard/beheer/overzicht" className="hover:text-[var(--huis-accent)] hover:underline">
          Overzicht aanpassen
        </Link>
      </p>
    </div>
  );
}
