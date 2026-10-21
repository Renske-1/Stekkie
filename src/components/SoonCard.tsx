import Link from "next/link";
import Card from "@/components/ui/Card";
import { formatCurrency } from "@/lib/format";
import { relativeDay } from "@/lib/soon";

export type SoonItem = { key: string; date: string; title: string; amount?: number; income?: boolean; href: string; kind: "vast" | "agenda" };

/** Wat er de komende dagen aan de beurt is: vaste lasten die worden afgeschreven en afspraken uit de agenda. */
export default function SoonCard({ items, today }: { items: SoonItem[]; today: string }) {
  if (items.length === 0) {
    return (
      <Card>
        <h2 className="text-sm font-medium text-foreground">Binnenkort</h2>
        <p className="mt-1 text-xs text-muted">
          De komende dagen staat er niets op de planning. Geef je vaste lasten een vaste dag in{" "}
          <Link href="/dashboard/budget" className="text-[var(--huis-accent)] hover:underline">
            Vast budget
          </Link>{" "}
          en zet afspraken in de{" "}
          <Link href="/dashboard/agenda" className="text-[var(--huis-accent)] hover:underline">
            agenda
          </Link>
          , dan zie je ze hier.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">Binnenkort</h2>
        <span className="text-xs text-muted">
          <Link href="/dashboard/huishoudboekje" className="hover:text-[var(--huis-accent)] hover:underline">
            Vaste lasten
          </Link>
          {" · "}
          <Link href="/dashboard/agenda" className="hover:text-[var(--huis-accent)] hover:underline">
            Agenda
          </Link>
        </span>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {items.map((item) => (
          <li key={item.key}>
            <Link href={item.href} className="flex items-center gap-3 py-2 text-sm hover:opacity-90">
              <span className="w-24 shrink-0 text-xs text-muted">{relativeDay(item.date, today)}</span>
              <span className="min-w-0 flex-1 truncate text-foreground">
                {item.title}
                <span className="ml-2 text-[11px] text-muted">{item.kind === "agenda" ? "afspraak" : item.income ? "komt binnen" : "wordt afgeschreven"}</span>
              </span>
              {item.amount !== undefined && (
                <span className={`tabular shrink-0 font-medium ${item.income ? "text-[var(--huis-groen)]" : "text-foreground"}`}>
                  {item.income ? "+" : ""}
                  {formatCurrency(item.amount)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
