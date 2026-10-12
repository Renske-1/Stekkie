import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency, monthLabel, monthRange } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import BankImport from "./BankImport";
import TransactionList, { type SectionOption, type Transaction } from "./TransactionList";

export const metadata = { title: "Bankafschrift" };

function shiftMonth(month: string, delta: number) {
  const { start } = monthRange(month);
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
}

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = typeof params.maand === "string" ? params.maand : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentMonth();
  const onlyNew = params.filter === "nieuw";

  const supabase = await createClient();
  const { start, end } = monthRange(month);

  let query = supabase
    .from("bank_transactions")
    .select("id, date, amount, counterparty, description, status, section_id")
    .order("date", { ascending: false })
    .limit(1000);
  query = onlyNew ? query.eq("status", "nieuw") : query.gte("date", start).lte("date", end);

  const [{ data, error }, { data: sectionData }, { count: newCount }] = await Promise.all([
    query,
    supabase.from("budget_sections").select("id, label, type").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("bank_transactions").select("id", { count: "exact", head: true }).eq("status", "nieuw"),
  ]);

  const transactions = (data ?? []) as Transaction[];
  const sections = (sectionData ?? []) as SectionOption[];
  const counted = transactions.filter((t) => t.status !== "genegeerd");
  const income = counted.filter((t) => t.amount > 0).reduce((sum, t) => sum + Number(t.amount), 0);
  const spent = counted.filter((t) => t.amount < 0).reduce((sum, t) => sum - Number(t.amount), 0);
  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.bank}
        color="blue"
        title="Bankafschrift"
        subtitle="Lees je afschriften in en deel ze in, zodat je ziet waar het geld echt naartoe gaat."
      />

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          Deze pagina is nog niet ingeschakeld: de tabel ontbreekt in de database.
        </p>
      ) : (
        <>
          <BankImport />

          <div className="flex flex-wrap items-center justify-between gap-3">
            {onlyNew ? (
              <h2 className="text-lg font-semibold text-foreground">Nog niet ingedeeld</h2>
            ) : (
              <div className="flex items-center gap-3">
                <Link href={`/dashboard/bank?maand=${previous}`} aria-label="Vorige maand" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
                  ←
                </Link>
                <h2 className="text-lg font-semibold capitalize text-foreground">{monthLabel(month)}</h2>
                <Link href={`/dashboard/bank?maand=${next}`} aria-label="Volgende maand" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
                  →
                </Link>
              </div>
            )}
            <Link
              href={onlyNew ? "/dashboard/bank" : "/dashboard/bank?filter=nieuw"}
              className="text-sm text-[var(--huis-accent)] hover:underline"
            >
              {onlyNew ? "Terug naar de maandoverzichten" : `Nog niet ingedeeld (${newCount ?? 0})`}
            </Link>
          </div>

          {!onlyNew && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-surface p-5 shadow-sm">
                <p className="text-sm text-muted">Binnengekomen</p>
                <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">{formatCurrency(income)}</p>
              </div>
              <div className="rounded-xl bg-surface p-5 shadow-sm">
                <p className="text-sm text-muted">Uitgegeven</p>
                <p className="mt-1 text-xl font-semibold text-[var(--huis-accent)]">{formatCurrency(spent)}</p>
              </div>
              <div className="rounded-xl bg-surface p-5 shadow-sm">
                <p className="text-sm text-muted">Verschil</p>
                <p className="mt-1 text-xl font-semibold text-foreground">{formatCurrency(income - spent)}</p>
              </div>
            </div>
          )}

          <TransactionList transactions={transactions} sections={sections} />
        </>
      )}
    </div>
  );
}
