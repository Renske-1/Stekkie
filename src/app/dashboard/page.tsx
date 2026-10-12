import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, daysBetween, formatCurrency, formatDate, monthRange, monthYearShort, todayISO } from "@/lib/format";
import { monthlyAmount, SECTION_PALETTE, type BudgetSectionRow } from "@/lib/budget";
import { knownSavingsBalanceSeries } from "@/lib/savings";
import { computeReview, planProgress, type ReviewTransaction } from "@/lib/review";
import Card from "@/components/ui/Card";
import DonutChart from "@/components/charts/DonutChart";
import LineChart from "@/components/charts/LineChart";
import { getOverviewPhotoUrl } from "./actions";
import PageHeader from "@/components/PageHeader";
import WelcomeBanner from "@/components/WelcomeBanner";
import MoveInDateForm from "./MoveInDateForm";
import MonthProgressCard from "./MonthProgressCard";
import { NAV_ICON_PATHS } from "@/lib/navigation";

export const metadata = { title: "Overzicht" };

export default async function OverzichtPage() {
  const supabase = await createClient();

  const { start: monthStart, end: monthEnd } = monthRange(currentMonth());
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
  ] =
    await Promise.all([
      supabase.from("build_costs").select("amount"),
      supabase.from("purchases").select("amount_now"),
      supabase.from("gifts").select("amount, status"),
      supabase.from("savings_goals").select("month, end_balance").order("month", { ascending: true }),
      supabase.from("house_settings").select("welcome_dismissed, renovation_mode").maybeSingle(),
      supabase.from("household_settings").select("move_in_date, overview_photo_path").maybeSingle(),
      supabase.from("budget_items").select("section_id, amount, frequency, is_estimate"),
      supabase.from("budget_sections").select("*").order("sort_order").order("created_at", { ascending: true }),
      supabase.from("unexpected_costs").select("amount").gte("date", monthStart).lte("date", monthEnd),
      supabase
        .from("bank_transactions")
        .select("date, amount, status, section_id")
        .gte("date", monthStart)
        .lte("date", monthEnd)
        .limit(1000),
    ]);

  const onvoorzienDezeMaand = (unexpectedCosts.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0);

  const overviewPhotoUrl = await getOverviewPhotoUrl(householdSettings.data?.overview_photo_path ?? null);

  const sections = (budgetSections.data ?? []) as BudgetSectionRow[];
  const sectionById = new Map(sections.map((s) => [s.id, s]));

  // Schattingen tellen bewust niet mee — zelfde regel als Vast budget, zodat de twee
  // pagina's geen tegenstrijdige cijfers tonen.
  const monthlyForSection = (predicate: (section: BudgetSectionRow | undefined) => boolean) =>
    (budgetItems.data ?? [])
      .filter((item) => !item.is_estimate && predicate(sectionById.get(item.section_id)))
      .reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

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
  const totaalUitgavenPerMaand = monthlyForSection((s) => s?.type === "uitgaven" && s.role !== "sparen");
  const saldoPerMaand = totaalInkomenPerMaand - totaalSparenPerMaand - totaalUitgavenPerMaand;
  // Lopende maand volgens de ingelezen afschriften, naast het plan. Alleen tonen als er iets is ingelezen.
  const plannedMonthlyBySection: Record<string, number> = {};
  for (const item of budgetItems.data ?? []) {
    if (item.is_estimate) continue;
    plannedMonthlyBySection[item.section_id] =
      (plannedMonthlyBySection[item.section_id] ?? 0) + monthlyAmount(Number(item.amount), item.frequency);
  }
  const monthReview = computeReview({
    period: currentMonth(),
    transactions: (bankThisMonth.data ?? []) as ReviewTransaction[],
    sections: sections.map((s) => ({ id: s.id, label: s.label, type: s.type })),
    plannedMonthlyBySection,
    manualUnexpected: [],
  });
  const savingsSpent = monthReview.categories
    .filter((c) => sectionById.get(c.sectionId)?.role === "sparen")
    .reduce((sum, c) => sum + c.actual, 0);
  const spentThisMonth = monthReview.spent - savingsSpent;
  const todayDate = todayISO();
  const monthProgress = planProgress(
    spentThisMonth,
    totaalUitgavenPerMaand,
    Number(todayDate.slice(8, 10)),
    Number(monthEnd.slice(8, 10)),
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
          subtitle="Inkomen, uitgaven en sparen in één oogopslag."
        />
      )}

      {!houseSettings.data?.welcome_dismissed && <WelcomeBanner />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <p className="text-sm text-muted">Inkomen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalInkomenPerMaand)}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Sparen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalSparenPerMaand)}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Uitgaven / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalUitgavenPerMaand)}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{saldoPerMaand >= 0 ? "Overschot" : "Tekort"} / maand</p>
          <p className={`mt-1 text-xl font-semibold ${saldoPerMaand >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
            {formatCurrency(saldoPerMaand)}
          </p>
        </Card>
      </div>

      {monthReview.monthsWithData > 0 && (
        <MonthProgressCard
          month={currentMonth()}
          income={monthReview.income}
          spent={spentThisMonth}
          planned={totaalUitgavenPerMaand}
          progress={monthProgress}
          unsortedCount={monthReview.unsortedCount}
        />
      )}

      {onvoorzienDezeMaand > 0 && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-foreground">Onvoorzien deze maand</h2>
              <p className="text-xs text-muted">
                Buiten je vaste budget —{" "}
                <Link href="/dashboard/onvoorzien" className="underline hover:text-[var(--huis-accent)]">
                  bekijk de uitgaven
                </Link>
                .
              </p>
            </div>
            <span className="shrink-0 text-lg font-semibold text-[var(--huis-accent)]">
              {formatCurrency(onvoorzienDezeMaand)}
            </span>
          </div>
        </Card>
      )}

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

      {renovationMode && (
        <>
      <div>
        <h2 className="text-lg font-semibold text-foreground">Bouw &amp; verhuizing</h2>
        <p className="text-sm text-muted">Extra: alleen relevant zolang je aan het (ver)bouwen of verhuizen bent.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">Totale bouwkosten tot nu toe</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalBouwkosten)}
          </p>
          <p className="mt-1 text-xs text-muted">
            <Link href="/dashboard/kosten" className="underline hover:text-[var(--huis-accent)]">
              Kosten
            </Link>{" "}
            +{" "}
            <Link href="/dashboard/aankopen" className="underline hover:text-[var(--huis-accent)]">
              aankopen (nu)
            </Link>
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Beschikbaar</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(beschikbaar)}
          </p>
          <p className="mt-1 text-xs text-muted">
            <Link href="/dashboard/sparen" className="underline hover:text-[var(--huis-accent)]">
              Spaargeld
            </Link>{" "}
            +{" "}
            <Link href="/dashboard/schenkingen" className="underline hover:text-[var(--huis-accent)]">
              ontvangen schenkingen
            </Link>
          </p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{verschil >= 0 ? "Overschot" : "Tekort"}</p>
          <p className={`mt-1 text-2xl font-semibold ${verschil >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
            {formatCurrency(verschil)}
          </p>
          <p className="mt-1 text-xs text-muted">Beschikbaar minus kosten tot nu toe</p>
        </Card>
      </div>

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
      )}
    </div>
  );
}
