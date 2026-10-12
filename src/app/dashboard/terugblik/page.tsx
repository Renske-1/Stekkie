import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency, monthLabel } from "@/lib/format";
import { monthlyAmount } from "@/lib/budget";
import { computeReview, type ReviewTransaction } from "@/lib/review";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import BarChart from "@/components/charts/BarChart";

export const metadata = { title: "Terugblik" };

const MONTH_NAMES = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const PAGE = 1000;

async function fetchAllTransactions(supabase: Awaited<ReturnType<typeof createClient>>, year: string) {
  const rows: ReviewTransaction[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("bank_transactions")
      .select("date, amount, status, section_id")
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`)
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
  const thisMonth = currentMonth();
  const requestedYear = typeof params.jaar === "string" && /^\d{4}$/.test(params.jaar) ? params.jaar : thisMonth.slice(0, 4);
  const requestedMonth =
    typeof params.maand === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.maand) ? params.maand : null;
  const year = requestedMonth ? requestedMonth.slice(0, 4) : requestedYear;
  const period = requestedMonth ?? year;

  const supabase = await createClient();
  const [{ rows, failed }, { data: sectionData }, { data: itemData }, { data: unexpectedData }] = await Promise.all([
    fetchAllTransactions(supabase, year),
    supabase.from("budget_sections").select("id, label, type").order("sort_order").order("created_at", { ascending: true }),
    supabase.from("budget_items").select("section_id, amount, frequency").eq("is_estimate", false),
    supabase.from("unexpected_costs").select("date, amount").gte("date", `${year}-01-01`).lte("date", `${year}-12-31`),
  ]);

  const plannedMonthlyBySection: Record<string, number> = {};
  for (const item of itemData ?? []) {
    plannedMonthlyBySection[item.section_id] =
      (plannedMonthlyBySection[item.section_id] ?? 0) + monthlyAmount(Number(item.amount), item.frequency);
  }

  const review = computeReview({
    period,
    transactions: rows,
    sections: (sectionData ?? []) as { id: string; label: string; type: "inkomsten" | "uitgaven" }[],
    plannedMonthlyBySection,
    manualUnexpected: (unexpectedData ?? []).map((e) => ({ date: e.date as string, amount: Number(e.amount) })),
  });

  const onvoorzienTotal = review.onvoorzienBank + review.onvoorzienManual;
  const expenseCats = review.categories.filter((c) => c.type === "uitgaven");
  const incomeCats = review.categories.filter((c) => c.type === "inkomsten");
  const verschil = review.income - review.spent;
  const title = requestedMonth ? monthLabel(requestedMonth) : year;
  const prevYear = String(Number(year) - 1);
  const nextYear = String(Number(year) + 1);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.terugblik}
        color="accent"
        title="Terugblik"
        subtitle="Wat er echt binnenkwam en uitging, naast wat je had gepland in Vast budget."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/terugblik?jaar=${prevYear}`} aria-label="Vorig jaar" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
            ←
          </Link>
          <h2 className="text-lg font-semibold capitalize text-foreground">{title}</h2>
          <Link href={`/dashboard/terugblik?jaar=${nextYear}`} aria-label="Volgend jaar" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
            →
          </Link>
        </div>
        {requestedMonth && (
          <Link href={`/dashboard/terugblik?jaar=${year}`} className="text-sm text-[var(--huis-accent)] hover:underline">
            Hele jaar {year}
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Kies een maand">
        {MONTH_NAMES.map((name, i) => {
          const month = `${year}-${String(i + 1).padStart(2, "0")}`;
          const active = requestedMonth === month;
          return (
            <Link
              key={month}
              href={`/dashboard/terugblik?maand=${month}`}
              className={`rounded-full px-3 py-1 text-xs capitalize ${
                active ? "bg-[var(--huis-accent)] text-white" : "bg-surface text-muted shadow-sm hover:text-foreground"
              }`}
            >
              {name}
            </Link>
          );
        })}
      </div>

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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <p className="text-sm text-muted">Binnengekomen</p>
              <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">{formatCurrency(review.income)}</p>
            </div>
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <p className="text-sm text-muted">Uitgegeven</p>
              <p className="mt-1 text-xl font-semibold text-foreground">{formatCurrency(review.spent)}</p>
            </div>
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <p className="text-sm text-muted">{verschil >= 0 ? "Overgehouden" : "Tekort"}</p>
              <p className={`mt-1 text-xl font-semibold ${verschil >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
                {formatCurrency(verschil)}
              </p>
            </div>
          </div>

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
              ({review.monthsWithData}). Schattingen tellen niet mee.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-normal">Hoofdpost</th>
                    <th className="px-3 py-2 text-right font-normal">Gepland</th>
                    <th className="px-3 py-2 text-right font-normal">Werkelijk</th>
                    <th className="py-2 pl-3 text-right font-normal">Verschil</th>
                  </tr>
                </thead>
                <tbody>
                  {expenseCats.map((c) => {
                    const diff = c.planned - c.actual;
                    return (
                      <tr key={c.sectionId} className="border-t border-border">
                        <td className="py-2 pr-3 text-foreground">{c.label}</td>
                        <td className="px-3 py-2 text-right text-muted">{formatCurrency(c.planned)}</td>
                        <td className="px-3 py-2 text-right text-foreground">{formatCurrency(c.actual)}</td>
                        <td className={`py-2 pl-3 text-right ${diff >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
                          {diff >= 0 ? "" : "−"}
                          {formatCurrency(Math.abs(diff))}
                        </td>
                      </tr>
                    );
                  })}
                  {onvoorzienTotal > 0 && (
                    <tr className="border-t border-border">
                      <td className="py-2 pr-3 text-foreground">
                        Onvoorzien
                        <span className="block text-xs text-muted">
                          bankafschrift {formatCurrency(review.onvoorzienBank)} · Onvoorziene kosten {formatCurrency(review.onvoorzienManual)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-muted">—</td>
                      <td className="px-3 py-2 text-right text-foreground">{formatCurrency(onvoorzienTotal)}</td>
                      <td className="py-2 pl-3 text-right text-muted">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {review.onvoorzienManual > 0 && review.onvoorzienBank > 0 && (
              <p className="mt-2 text-xs text-muted">
                Staat dezelfde kost zowel op je afschrift als bij Onvoorziene kosten, dan telt hij hier dubbel.
              </p>
            )}
          </div>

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
