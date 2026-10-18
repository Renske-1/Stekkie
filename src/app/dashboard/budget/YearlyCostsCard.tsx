import { formatCurrency } from "@/lib/format";
import type { YearlyCost } from "@/lib/yearlyCosts";

/** Kosten die niet elke maand komen, en wat je per maand opzij moet zetten om ze te kunnen betalen. */
export default function YearlyCostsCard({ entries, reservePerMonth }: { entries: YearlyCost[]; reservePerMonth: number }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-foreground">
        Zet elke maand <span className="font-semibold">{formatCurrency(reservePerMonth)}</span> opzij, dan is er altijd geld voor deze {entries.length}{" "}
        {entries.length === 1 ? "kostenpost" : "kostenposten"}.
      </p>
      <ul className="divide-y divide-border rounded-xl bg-surface shadow-sm">
        {entries.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium text-foreground">{e.name}</span>
            <span className="text-xs text-muted">
              {formatCurrency(e.amount)} {e.when}
              {e.monthsAway === 0 ? " · deze maand" : e.monthsAway === 1 ? " · volgende maand" : ""}
            </span>
            <span className="tabular w-24 shrink-0 text-right text-foreground">{formatCurrency(e.perMonth)} / mnd</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
