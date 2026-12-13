import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { groupDeductible, type DeductibleRow } from "@/lib/deductible";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import Input from "@/components/ui/Input";

export const metadata = { title: "Jaaroverzicht aangifte" };

export default async function AangiftePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const thisYear = Number(todayISO().slice(0, 4));
  const requested = typeof params.jaar === "string" ? Number(params.jaar) : NaN;
  // Standaard het vorige jaar: daarvoor doe je in het voorjaar aangifte.
  const year = Number.isInteger(requested) && requested >= 2000 && requested <= thisYear + 1 ? requested : thisYear - 1;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("unexpected_costs")
    .select("date, description, amount, deductible")
    .not("deductible", "is", null)
    .gte("date", `${year}-01-01`)
    .lte("date", `${year}-12-31`)
    .order("date");

  const groups = groupDeductible((data ?? []) as DeductibleRow[]);
  const total = groups.reduce((sum, g) => sum + g.total, 0);
  const years = [thisYear, thisYear - 1, thisYear - 2, thisYear - 3];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.exporteren}
        color="accent"
        title="Jaaroverzicht aangifte"
        subtitle="De uitgaven die je in het Huishoudboekje als aftrekbaar hebt gemarkeerd, per soort en met totalen. Handig bij je belastingaangifte. Dit is geen belastingadvies: of en hoeveel je mag aftrekken, hangt van je situatie af."
      />

      <nav className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1" aria-label="Jaar">
        {years.map((y) => (
          <Link
            key={y}
            href={`/dashboard/export/aangifte?jaar=${y}`}
            aria-current={y === year ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${y === year ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:text-foreground"}`}
          >
            {y}
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : groups.length === 0 ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          Geen aftrekbare uitgaven gemarkeerd in {year}. Markeer zorgkosten, giften of studiekosten bij het invoeren in het{" "}
          <Link href="/dashboard/huishoudboekje" className="text-[var(--huis-accent)] hover:underline">
            Huishoudboekje
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-xs text-muted">Totaal gemarkeerd in {year}</p>
            <p className="text-2xl font-semibold text-foreground">{formatCurrency(total)}</p>
          </div>
          {groups.map((group) => (
            <section key={group.kind} className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby={`soort-${group.kind}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={`soort-${group.kind}`} className="text-sm font-medium text-foreground">
                  {group.label}
                </h2>
                <span className="text-sm font-semibold text-foreground">{formatCurrency(group.total)}</span>
              </div>
              <ul className="mt-2 flex flex-col divide-y divide-border">
                {group.rows.map((row, i) => (
                  <li key={`${row.date}-${i}`} className="flex items-center gap-4 py-2 text-sm">
                    <span className="w-28 shrink-0 text-xs text-muted">{formatDate(row.date)}</span>
                    <span className="min-w-0 flex-1 truncate text-foreground">{row.description || "Zonder omschrijving"}</span>
                    <span className="shrink-0 text-foreground">{formatCurrency(Number(row.amount))}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <form method="get" action="/dashboard/export/belasting" className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-sm font-medium text-foreground">Download als PDF</h2>
          <p className="mt-1 text-xs text-muted">
            Het jaaroverzicht met deze uitgaven en je woonkosten. Vul eventueel je hypotheekrente en WOZ-waarde in, dan staan die er ook in.
          </p>
        </div>
        <input type="hidden" name="year" value={year} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Betaalde hypotheekrente (€, optioneel)" type="number" name="rente" step="0.01" min="0" />
          <Input label="WOZ-waarde (€, optioneel)" type="number" name="woz" step="0.01" min="0" />
        </div>
        <button type="submit" className="w-fit rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Download jaaroverzicht {year} (PDF)
        </button>
      </form>
    </div>
  );
}
