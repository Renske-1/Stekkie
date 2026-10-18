import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency, monthRange, todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { plannedInMonth, type BudgetSectionRow } from "@/lib/budget";
import { loadExpenseOptions } from "@/lib/expenseCategories";
import { budgetBars, type BarStatus } from "@/lib/huishoudboekje";
import { computeReview, type ReviewTransaction } from "@/lib/review";
import { loadSetAside } from "@/lib/setAsideData";
import { dueEntriesForMonth } from "@/lib/dueDates";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import PeriodNav from "@/components/PeriodNav";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { AddUnexpectedCostForm, type UnexpectedCost } from "./CostForms";
import { getReceiptUrls } from "./actions";
import BoekjeList from "./BoekjeList";
import SetAsideCard from "./SetAsideCard";
import DueCard from "./DueCard";

export const metadata = { title: "Huishoudboekje" };

const BOEKJE_TABS = [
  { href: "/dashboard/huishoudboekje", label: "Deze maand" },
  { href: "/dashboard/terugblik", label: "Terugblik" },
];

const BAR_COLOR: Record<BarStatus, string> = {
  ruim: "bg-accent",
  bijna: "bg-yellow-500",
  over: "bg-danger",
  "geen-budget": "bg-nav-blue",
};

export default async function HuishoudboekjePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = typeof params.maand === "string" ? params.maand : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentMonth();
  const { start, end } = monthRange(month);
  const monthNumber = Number(month.slice(5));

  const supabase = await createClient();
  const [rowsResult, { data: manualAll }, { data: sectionData }, { data: itemData }, bank, options] = await Promise.all([
    supabase.from("unexpected_costs").select("*").gte("date", start).lte("date", end).order("date", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("unexpected_costs").select("date, amount, category, item_id").gte("date", start).lte("date", end),
    supabase.from("budget_sections").select("id, label, type, role").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("budget_items").select("id, name, section_id, amount, frequency, months, is_estimate, pay_day"),
    supabase.from("bank_transactions").select("date, amount, status, section_id, item_id").gte("date", start).lte("date", end).limit(2000),
    loadExpenseOptions(supabase),
  ]);

  const rows = (rowsResult.data ?? []) as UnexpectedCost[];
  const sections = (sectionData ?? []) as BudgetSectionRow[];
  const items = (itemData ?? []) as { id: string; name: string; section_id: string; amount: number; frequency: string; months: number[] | null; is_estimate: boolean; pay_day: number | null }[];

  // Wat er begroot is voor deze maand, per hoofdpost (schattingen tellen niet mee, net als in Vast budget).
  const plannedBySection: Record<string, number> = {};
  for (const item of items) {
    if (item.is_estimate) continue;
    plannedBySection[item.section_id] = (plannedBySection[item.section_id] ?? 0) + plannedInMonth(item, monthNumber);
  }

  // Wat er besteed is: aankopen uit dit boekje, overige uitgaven en ingelezen bankregels, bij elkaar.
  const review = computeReview({
    period: month,
    transactions: (bank.data ?? []) as ReviewTransaction[],
    sections: sections.map((s) => ({ id: s.id, label: s.label, type: s.type })),
    plannedMonthlyBySection: {},
    manualUnexpected: (manualAll ?? []).map((r) => ({
      date: r.date as string,
      amount: Number(r.amount),
      category: r.category as string,
      item_id: (r.item_id as string | null) ?? null,
    })),
  });
  const spentBySection: Record<string, number> = {};
  for (const c of review.categories) spentBySection[c.sectionId] = c.actual;

  const bars = budgetBars(sections, plannedBySection, spentBySection);
  const budgeted = bars.reduce((sum, b) => sum + b.planned, 0);
  const spentOnBudgeted = bars.reduce((sum, b) => sum + b.spent, 0);
  const otherSpent = review.onvoorzienManual + review.onvoorzienBank;
  const left = budgeted - bars.filter((b) => b.planned > 0).reduce((sum, b) => sum + b.spent, 0);

  const dueEntries = dueEntriesForMonth(
    items,
    Object.fromEntries(sections.map((s) => [s.id, s.type])),
    month,
    todayISO(),
    ((bank.data ?? []) as { date: string; amount: number | string; item_id: string | null }[]).map((b) => ({ date: b.date, amount: Number(b.amount), item_id: b.item_id })),
  );

  const setAside = await loadSetAside(supabase, month, items, sections);
  const receiptUrls = await getReceiptUrls(rows.flatMap((r) => (r.receipt_path ? [r.receipt_path] : [])));
  const postNames: Record<string, string> = Object.fromEntries(items.map((i) => [i.id, i.name]));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.huishoudboekje}
        color="teal"
        title="Huishoudboekje"
        subtitle="Schrijf elke uitgave meteen op, van boodschappen tot een reparatie bij de garage. Scan een bonnetje en het wordt ingevuld. Zie direct hoeveel je nog over hebt per hoofdpost."
      />

      <PageTabs tabs={BOEKJE_TABS} active="/dashboard/huishoudboekje" />

      {rowsResult.error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Het huishoudboekje is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <>
          <PeriodNav basePath="/dashboard/huishoudboekje" year={month.slice(0, 4)} month={month} />

          <AddUnexpectedCostForm categories={options.categories} posts={options.posts} keepOpen defaultOpen />

          <StatGrid columns={3}>
            <StatCard label="Uitgegeven deze maand" value={formatCurrency(spentOnBudgeted + otherSpent)} />
            <StatCard label="Begroot" value={formatCurrency(budgeted)} tone="muted" />
            <StatCard
              label={left >= 0 ? "Nog over" : "Over budget"}
              value={formatCurrency(Math.abs(left))}
              tone={left >= 0 ? "positive" : "negative"}
              hint="Van de posten waar een budget voor is"
            />
          </StatGrid>

          <DueCard entries={dueEntries} anyPayDay={items.some((i) => i.pay_day)} />

          {bars.length > 0 && (
            <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="per-post">
              <h2 id="per-post" className="text-sm font-medium text-foreground">
                Per hoofdpost
              </h2>
              <p className="mt-1 text-xs text-muted">Telt uitgaven uit dit boekje en ingelezen bankregels mee.</p>
              <ul className="mt-4 flex flex-col gap-4">
                {bars.map((b) => (
                  <li key={b.sectionId}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-foreground">{b.label}</span>
                      <span className="tabular text-muted">
                        {formatCurrency(b.spent)}
                        {b.status !== "geen-budget" && <> van {formatCurrency(b.planned)}</>}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/10"
                      role="progressbar"
                      aria-valuenow={Math.round(Math.min(b.ratio, 1) * 100)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={b.label}
                    >
                      <div className={`h-full rounded-full ${BAR_COLOR[b.status]}`} style={{ width: `${Math.min(b.ratio, 1) * 100}%` }} />
                    </div>
                    <p className={`mt-1 text-xs ${b.status === "over" ? "text-danger" : "text-muted"}`}>
                      {b.status === "geen-budget"
                        ? "Hier is nog geen budget voor ingesteld."
                        : b.left >= 0
                          ? `Nog ${formatCurrency(b.left)} over`
                          : `${formatCurrency(Math.abs(b.left))} over budget`}
                    </p>
                  </li>
                ))}
                {otherSpent > 0.004 && (
                  <li className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-foreground">Zonder hoofdpost</span>
                    <span className="tabular text-muted">{formatCurrency(otherSpent)}</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          <SetAsideCard incomes={setAside.incomes} buckets={setAside.buckets} alreadySet={setAside.alreadySet} />

          <section className="flex flex-col gap-3" aria-labelledby="aankopen">
            <h2 id="aankopen" className="text-sm font-medium text-foreground">
              Uitgaven
            </h2>
            <BoekjeList rows={rows} receiptUrls={receiptUrls} categories={options.categories} posts={options.posts} postNames={postNames} />
          </section>
        </>
      )}
    </div>
  );
}
