import Link from "next/link";
import { currentMonth, monthTitle, shiftMonth } from "@/lib/format";

const MONTH_NAMES = ["Jan", "Feb", "Mrt", "Apr", "Mei", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"];

const arrow = "rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5";

/**
 * De periodekeuze voor alle pagina's met maanden of jaren (Bankafschrift, Terugblik): pijltjes naar de
 * vorige/volgende periode, een titel, de twaalf maanden van het jaar, en optioneel een keuze Maand/Jaar.
 * De maand staat in de link als ?maand=2026-10 en het jaar als ?jaar=2026.
 */
export default function PeriodNav({
  basePath,
  year,
  month,
  allowYear = false,
}: {
  basePath: string;
  year: string;
  month: string | null;
  allowYear?: boolean;
}) {
  const title = month ? monthTitle(month) : year;
  const previous = month ? `maand=${shiftMonth(month, -1)}` : `jaar=${Number(year) - 1}`;
  const next = month ? `maand=${shiftMonth(month, 1)}` : `jaar=${Number(year) + 1}`;
  const thisMonth = currentMonth();
  const monthOfYear = thisMonth.startsWith(year) ? thisMonth : `${year}-01`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`${basePath}?${previous}`} aria-label={month ? "Vorige maand" : "Vorig jaar"} className={arrow}>
            ←
          </Link>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <Link href={`${basePath}?${next}`} aria-label={month ? "Volgende maand" : "Volgend jaar"} className={arrow}>
            →
          </Link>
        </div>

        {allowYear && (
          <div className="flex gap-1 rounded-lg bg-surface p-1 shadow-sm">
            {(
              [
                ["Maand", `maand=${month ?? monthOfYear}`, month !== null],
                ["Jaar", `jaar=${year}`, month === null],
              ] as const
            ).map(([label, query, active]) => (
              <Link
                key={label}
                href={`${basePath}?${query}`}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-4 py-1.5 text-sm transition ${
                  active ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:bg-black/5"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kies een maand">
        {MONTH_NAMES.map((name, i) => {
          const value = `${year}-${String(i + 1).padStart(2, "0")}`;
          const active = month === value;
          return (
            <Link
              key={value}
              href={`${basePath}?maand=${value}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs ${
                active ? "bg-[var(--huis-accent)] text-white" : "bg-surface text-muted shadow-sm hover:text-foreground"
              }`}
            >
              {name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
