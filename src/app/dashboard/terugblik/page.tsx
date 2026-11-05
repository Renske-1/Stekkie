import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, monthTitle, todayISO } from "@/lib/format";
import { loadMovers } from "@/lib/insightsData";
import InsightsCard from "./InsightsCard";
import { currentPeriod, periodRange } from "@/lib/period";
import { getMonthStartDay } from "@/lib/monthStart";
import { isSeasonal, monthlyAmount } from "@/lib/budget";
import { budgetVerdict, computeReview, summarizeBudget, VERDICT_LABEL, type BudgetVerdict, type ReviewTransaction } from "@/lib/review";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import { BOEKJE_TABS } from "@/lib/tabs";
import BarChart from "@/components/charts/BarChart";
import PeriodNav from "@/components/PeriodNav";
import StatCard, { StatGrid } from "@/components/ui/StatCard";

export const metadata = { title: "Terugblik" };

const VERDICT_STYLE: Record<BudgetVerdict, string> = {
  goed: "bg-[var(--huis-groen)]/12 text-[var(--huis-groen)]",
  ruim: "bg-nav-blue/12 text-nav-blue",
  krap: "bg-danger/10 text-danger",
  "niet-begroot": "bg-yellow-500/15 text-yellow-700",
};

const MONTH_NAMES = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const PAGE = 1000;

async function fetchAllTransactions(supabase: Awaited<ReturnType<typeof createClient>>, from_: string, to: string) {
  const rows: ReviewTransaction[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("bank_transactions")
      .select("date, amount, status, section_id, item_id")
      .gte("date", from_)
      .lte("date", to)
      .order("date")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return { rows, failed: true };
    rows.push(...((data ?? []) as ReviewTransaction[]));
    if (!data || data.length < PAGE) break;
  }
  return { rows, failed: false };
}

export default async function TerugblikPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const startDay = await getMonthStartDay(supabase);
  const thisMonth = currentPeriod(todayISO(), startDay);
  const requestedYear = typeof params.jaar === "string" && /^\d{4}$/.test(params.jaar) ? params.jaar : thisMonth.slice(0, 4);
  const requestedMonth =
    typeof params.maand === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.maand) ? params.maand : null;
  const year = requestedMonth ? requestedMonth.slice(0, 4) : requestedYear;
  const period = requestedMonth ?? year;
  // Een jaar loopt van de eerste periode die erin begint tot en met de laatste (bij een eigen startdag schuift dat mee).
  const yearStart = periodRange(`${year}-01`, startDay).start;
  const yearEnd = periodRange(`${year}-12`, startDay).end;

  const [{ rows, failed }, { data: sectionData }, { data: itemData }, { data: unexpectedData }] = await Promise.all([
    fetchAllTransactions(supabase, yearStart, yearEnd),
    supabase.from("budget_sections").select("id, label, type, role").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("budget_items").select("id, name, section_id, amount, frequency, months, is_estimate").order("name"),
    supabase.from("unexpected_costs").select("date, amount, category, item_id").gte("date", yearStart).lte("date", yearEnd),
  ]);

  const plannedMonthlyBySection: Record<string, number> = {};
  const plannedMonthlyByItem: Record<string, number> = {};
  const seasonalItems: { id: string; section_id: string; amount: number; months: number[] }[] = [];
  for (const item of itemData ?? []) {
    // Schattingen tellen niet mee in het plan; een uitgave mag er wel aan gekoppeld zijn.
    if (item.is_estimate) continue;
    // Posten die alleen in bepaalde maanden tellen, rekenen we per maand mee in plaats van gemiddeld.
    if (isSeasonal(item)) {
      seasonalItems.push({ id: item.id as string, section_id: item.section_id as string, amount: Number(item.amount), months: item.months as number[] });
      continue;
    }
    const monthly = monthlyAmount(Number(item.amount), item.frequency);
    plannedMonthlyBySection[item.section_id] = (plannedMonthlyBySection[item.section_id] ?? 0) + monthly;
    plannedMonthlyByItem[item.id] = monthly;
  }

  const review = computeReview({
    period,
    startDay,
    transactions: rows,
    sections: (sectionData ?? []) as { id: string; label: string; type: "inkomsten" | "uitgaven" }[],
    plannedMonthlyBySection,
    items: (itemData ?? []).map((i) => ({ id: i.id as string, section_id: i.section_id as string, name: i.name as string })),
    plannedMonthlyByItem,
    seasonalItems,
    manualUnexpected: (unexpectedData ?? []).map((e) => ({
      date: e.date as string,
      amount: Number(e.amount),
      category: e.category as string,
      item_id: (e.item_id as string | null) ?? null,
    })),
  });

  // Wat valt er op? Alleen bij een maand die al voorbij is; een lopende maand is nog niet vergelijkbaar.
  const movers =
    requestedMonth && periodRange(requestedMonth, startDay).end < todayISO()
      ? await loadMovers(supabase, requestedMonth, startDay, (sectionData ?? []) as { id: string; label: string; type: string; role: string | null }[])
      : null;

  const onvoorzienTotal = review.onvoorzienBank + review.onvoorzienManual;
  const expenseCats = review.categories.filter((c) => c.type === "uitgaven");
  const incomeCats = review.categories.filter((c) => c.type === "inkomsten");
  const verschil = review.income - review.spent;
  const summary = summarizeBudget(review.categories, review.monthsWithData);
  const usedPct = summary.planned > 0 ? Math.round((summary.actual / summary.planned) * 100) : null;
  const title = requestedMonth ? monthTitle(requestedMonth) : year;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.terugblik}
        color="accent"
        title={requestedMonth ? "Maandoverzicht" : "Terugblik"}
        subtitle="Wat er echt binnenkwam en uitging, naast wat je had gepland in Vast budget: en of je het goed begroot hebt."
      />

      <PageTabs tabs={BOEKJE_TABS} active="/dashboard/terugblik" />

      <PeriodNav basePath="/dashboard/terugblik" year={year} month={requestedMonth} allowYear startDay={startDay} />

      {movers && <InsightsCard movers={movers} />}

      {failed ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          De terugblik is nog niet ingeschakeld: de tabel met bankafschriften ontbreekt in de database.
        </p>
      ) : review.monthsWithData === 0 && onvoorzienTotal === 0 ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          Voor {title} is nog niets ingelezen.{" "}
          <Link href="/dashboard/bank" className="text-[var(--huis-accent)] underline">
            Lees eerst een bankafschrift in
          </Link>
          .
        </p>
      ) : (
        <>
          <StatGrid columns={3}>
            <StatCard label="Binnengekomen" value={formatCurrency(review.income)} tone="positive" />
            <StatCard label="Uitgegeven" value={formatCurrency(review.spent)} />
            <StatCard
              label={verschil >= 0 ? "Overgehouden" : "Tekort"}
              value={formatCurrency(Math.abs(verschil))}
              tone={verschil >= 0 ? "positive" : "negative"}
            />
          </StatGrid>

          {summary.planned > 0 && (
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <h2 className="text-sm font-medium text-foreground">Hoe goed had je het begroot?</h2>
              <p className="mt-2 text-sm text-foreground">
                Je begrootte {formatCurrency(summary.planned)} aan uitgaven en gaf {formatCurrency(summary.actual)} uit
                {usedPct !== null && <> ({usedPct}%)</>}.{" "}
                {summary.counts.goed + summary.counts.ruim + summary.counts.krap + summary.counts["niet-begroot"] > 0 && (
                  <>
                    {summary.counts.goed} van de{" "}
                    {summary.counts.goed + summary.counts.ruim + summary.counts.krap + summary.counts["niet-begroot"]} posten{" "}
                    {summary.counts.goed === 1 ? "was" : "waren"} goed begroot.
                  </>
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["goed", "ruim", "krap", "niet-begroot"] as const)
                  .filter((v) => summary.counts[v] > 0)
                  .map((v) => (
                    <span key={v} className={`rounded-full px-3 py-1 text-xs font-medium ${VERDICT_STYLE[v]}`}>
                      {summary.counts[v]} × {VERDICT_LABEL[v].toLowerCase()}
                    </span>
                  ))}
              </div>
              {summary.advice.length > 0 && (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="text-xs font-medium tracking-wide text-muted uppercase">Wat je kunt bijstellen</p>
                  <ul className="mt-2 flex flex-col gap-1.5 text-sm text-foreground">
                    {summary.advice.slice(0, 5).map((a) => (
                      <li key={a.label} className="flex gap-2">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.verdict === "ruim" ? "bg-nav-blue" : a.verdict === "krap" ? "bg-danger" : "bg-yellow-500"}`} />
                        {a.text}
                      </li>
                    ))}
                  </ul>
                  <Link href="/dashboard/budget" className="mt-3 inline-block text-sm text-[var(--huis-accent)] underline">
                    Naar Vast budget
                  </Link>
                </div>
              )}
            </div>
          )}

          {!requestedMonth && (
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-medium text-foreground">Per maand</h2>
              <BarChart
                data={review.months.map((m, i) => ({ label: MONTH_NAMES[i], a: m.income, b: m.spent }))}
                labelA="Binnengekomen"
                labelB="Uitgegeven"
                formatValue={formatCurrency}
              />
            </div>
          )}

          {review.unsortedCount > 0 && (
            <div className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-5 shadow-sm">
              <p className="text-sm text-foreground">
                {review.unsortedCount} regel{review.unsortedCount === 1 ? "" : "s"} nog niet ingedeeld
                {review.unsortedSpent > 0 && <> ({formatCurrency(review.unsortedSpent)} aan uitgaven)</>}. Die tellen mee
                in het totaal, maar nog niet bij een hoofdpost.{" "}
                <Link href="/dashboard/bank?filter=nieuw" className="text-[var(--huis-accent)] underline">
                  Nu indelen
                </Link>
              </p>
            </div>
          )}

          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <h2 className="text-sm font-medium text-foreground">Uitgaven: gepland en werkelijk</h2>
            <p className="mt-1 text-xs text-muted">
              Gepland is je Vast budget per maand, vermenigvuldigd met het aantal maanden waarvoor je iets hebt ingelezen
              of ingevoerd ({review.monthsWithData}). Schattingen tellen niet mee. Uitgaven uit het Huishoudboekje tellen mee bij de hoofdpost met
              dezelfde naam als hun categorie.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-normal">Hoofdpost</th>
                    <th className="px-3 py-2 text-right font-normal">Gepland</th>
                    <th className="px-3 py-2 text-right font-normal">Werkelijk</th>
                    <th className="px-3 py-2 text-right font-normal">Verschil</th>
                    <th className="py-2 pl-3 text-right font-normal">Oordeel</th>
                  </tr>
                </thead>
                <tbody>
                  {expenseCats.map((c) => {
                    const diff = c.planned - c.actual;
                    const verdict = budgetVerdict(c.planned, c.actual);
                    return (
                      <tr key={c.sectionId} className="border-t border-border">
                        <td className="py-2 pr-3 text-foreground">
                          {c.label}
                          {c.manual > 0 && <span className="block text-xs text-muted">waarvan {formatCurrency(c.manual)} uit je Huishoudboekje</span>}
                        </td>
                        <td className="px-3 py-2 text-right text-muted">{formatCurrency(c.planned)}</td>
                        <td className="px-3 py-2 text-right text-foreground">{formatCurrency(c.actual)}</td>
                        <td className={`px-3 py-2 text-right ${diff >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
                          {diff >= 0 ? "" : "−"}
                          {formatCurrency(Math.abs(diff))}
                        </td>
                        <td className="py-2 pl-3 text-right">
                          {verdict && (
                            <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${VERDICT_STYLE[verdict]}`}>
                              {VERDICT_LABEL[verdict]}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {onvoorzienTotal > 0 && (
                    <tr className="border-t border-border">
                      <td className="py-2 pr-3 text-foreground">
                        Overige uitgaven
                        <span className="block text-xs text-muted">
                          bankafschrift {formatCurrency(review.onvoorzienBank)} · handmatig {formatCurrency(review.onvoorzienManual)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-muted">—</td>
                      <td className="px-3 py-2 text-right text-foreground">{formatCurrency(onvoorzienTotal)}</td>
                      <td className="px-3 py-2 text-right text-muted">—</td>
                      <td className="py-2 pl-3 text-right text-muted">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {review.onvoorzienManual > 0 && review.onvoorzienBank > 0 && (
              <p className="mt-2 text-xs text-muted">
                Staat dezelfde kost zowel op je afschrift (ingedeeld of als onvoorzien) als in je Huishoudboekje, dan telt hij dubbel. Kies dan één van de twee.
              </p>
            )}
          </div>

          {expenseCats.some((c) => c.items.length > 0) && (
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <h2 className="text-sm font-medium text-foreground">Per post</h2>
              <p className="mt-1 text-xs text-muted">
                Kies bij een uitgave de post uit Vast budget (bij Bankafschrift of Huishoudboekje), dan zie je hier per post of je goed begroot hebt.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {expenseCats
                  .filter((c) => c.items.length > 0)
                  .map((c) => {
                    const assigned = c.items.reduce((sum, i) => sum + i.actual, 0);
                    const reliable = assigned > 0.004;
                    return (
                      <details key={c.sectionId} className="group rounded-lg border border-border">
                        <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-foreground">
                          <span className="font-medium">{c.label}</span>
                          <span className="text-xs text-muted">
                            {c.items.length} post{c.items.length === 1 ? "" : "en"}
                          </span>
                        </summary>
                        <div className="overflow-x-auto px-3 pb-3">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="text-left text-xs text-muted">
                                <th className="py-2 pr-3 font-normal">Post</th>
                                <th className="px-3 py-2 text-right font-normal">Gepland</th>
                                <th className="px-3 py-2 text-right font-normal">Werkelijk</th>
                                <th className="px-3 py-2 text-right font-normal">Verschil</th>
                                <th className="py-2 pl-3 text-right font-normal">Oordeel</th>
                              </tr>
                            </thead>
                            <tbody>
                              {c.items.map((i) => {
                                const diff = i.planned - i.actual;
                                const verdict = reliable ? budgetVerdict(i.planned, i.actual) : null;
                                return (
                                  <tr key={i.itemId} className="border-t border-border">
                                    <td className="py-2 pr-3 text-foreground">{i.name}</td>
                                    <td className="px-3 py-2 text-right text-muted">{formatCurrency(i.planned)}</td>
                                    <td className="px-3 py-2 text-right text-foreground">{formatCurrency(i.actual)}</td>
                                    <td className={`px-3 py-2 text-right ${diff >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
                                      {diff >= 0 ? "" : "−"}
                                      {formatCurrency(Math.abs(diff))}
                                    </td>
                                    <td className="py-2 pl-3 text-right">
                                      {verdict && (
                                        <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${VERDICT_STYLE[verdict]}`}>
                                          {VERDICT_LABEL[verdict]}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                              {c.unassigned > 0.004 && (
                                <tr className="border-t border-border">
                                  <td className="py-2 pr-3 text-muted" colSpan={2}>
                                    Nog niet bij een post ingedeeld
                                  </td>
                                  <td className="px-3 py-2 text-right text-foreground">{formatCurrency(c.unassigned)}</td>
                                  <td className="px-3 py-2" colSpan={2} />
                                </tr>
                              )}
                            </tbody>
                          </table>
                          {!reliable && (
                            <p className="mt-1 text-xs text-muted">
                              Er is nog niets bij een post van {c.label} ingedeeld, dus een oordeel per post is nog niet te geven.
                            </p>
                          )}
                        </div>
                      </details>
                    );
                  })}
              </div>
            </div>
          )}

          {incomeCats.length > 0 && (
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <h2 className="text-sm font-medium text-foreground">Inkomsten: gepland en werkelijk</h2>
              <ul className="mt-3 divide-y divide-border text-sm">
                {incomeCats.map((c) => (
                  <li key={c.sectionId} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-foreground">{c.label}</span>
                    <span className="text-muted">
                      gepland {formatCurrency(c.planned)} · werkelijk{" "}
                      <span className="text-foreground">{formatCurrency(c.actual)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
