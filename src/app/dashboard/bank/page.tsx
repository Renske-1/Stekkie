import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatCurrency, todayISO } from "@/lib/format";
import { currentPeriod, periodRange } from "@/lib/period";
import { getMonthStartDay } from "@/lib/monthStart";
import { detectRecurring, type RecurringTx } from "@/lib/recurring";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import { BOEKJE_TABS } from "@/lib/tabs";
import PeriodNav from "@/components/PeriodNav";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import BankImport from "./BankImport";
import RecurringCard from "./RecurringCard";
import TransactionList, { type ItemOption, type SectionOption, type Transaction } from "./TransactionList";

export const metadata = { title: "Bankafschrift" };

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = typeof params.maand === "string" ? params.maand : "";
  const onlyNew = params.filter === "nieuw";

  const supabase = await createClient();
  const startDay = await getMonthStartDay(supabase);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentPeriod(todayISO(), startDay);
  const { start, end } = periodRange(month, startDay);

  let query = supabase
    .from("bank_transactions")
    .select("id, date, amount, counterparty, description, status, section_id, item_id")
    .order("date", { ascending: false })
    .limit(1000);
  query = onlyNew ? query.eq("status", "nieuw") : query.gte("date", start).lte("date", end);

  const [{ data, error }, { data: sectionData }, { count: newCount }, { data: itemData }, { data: recentData }] = await Promise.all([
    query,
    supabase.from("budget_sections").select("id, label, type").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("bank_transactions").select("id", { count: "exact", head: true }).eq("status", "nieuw"),
    supabase.from("budget_items").select("id, name, section_id").order("name"),
    supabase
      .from("bank_transactions")
      .select("id, date, amount, counterparty, description, status, section_id, item_id")
      .gte("date", addDays(todayISO(), -400))
      .order("date", { ascending: false })
      .limit(3000),
  ]);

  const transactions = (data ?? []) as Transaction[];
  const sections = (sectionData ?? []) as SectionOption[];
  const items = (itemData ?? []) as ItemOption[];
  const recurring = detectRecurring((recentData ?? []) as RecurringTx[], items.map((i) => i.name));
  const counted = transactions.filter((t) => t.status !== "genegeerd");
  const income = counted.filter((t) => t.amount > 0).reduce((sum, t) => sum + Number(t.amount), 0);
  const spent = counted.filter((t) => t.amount < 0).reduce((sum, t) => sum - Number(t.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.bank}
        color="blue"
        title="Bankafschrift"
        subtitle="Lees je afschriften in en deel ze in, zodat je ziet waar het geld echt naartoe gaat."
      />

      <PageTabs tabs={BOEKJE_TABS} active="/dashboard/bank" />

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          Deze pagina is nog niet ingeschakeld: de tabel ontbreekt in de database.
        </p>
      ) : (
        <>
          <BankImport />

          <RecurringCard suggestions={recurring} sections={sections} />

          {onlyNew ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">Nog niet ingedeeld</h2>
              <Link href="/dashboard/bank" className="text-sm text-[var(--huis-accent)] hover:underline">
                Terug naar de maandoverzichten
              </Link>
            </div>
          ) : (
            <>
              <PeriodNav basePath="/dashboard/bank" year={month.slice(0, 4)} month={month} startDay={startDay} />
              <div className="flex justify-end">
                <Link href="/dashboard/bank?filter=nieuw" className="text-sm text-[var(--huis-accent)] hover:underline">
                  Nog niet ingedeeld ({newCount ?? 0})
                </Link>
              </div>
              <StatGrid columns={3}>
                <StatCard label="Binnengekomen" value={formatCurrency(income)} tone="positive" />
                <StatCard label="Uitgegeven" value={formatCurrency(spent)} />
                <StatCard
                  label={income - spent >= 0 ? "Overgehouden" : "Tekort"}
                  value={formatCurrency(Math.abs(income - spent))}
                  tone={income - spent >= 0 ? "positive" : "negative"}
                />
              </StatGrid>
            </>
          )}

          <TransactionList transactions={transactions} sections={sections} items={items} />
        </>
      )}
    </div>
  );
}
