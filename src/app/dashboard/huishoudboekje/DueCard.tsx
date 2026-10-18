import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import type { DueEntry } from "@/lib/dueDates";

const dayFormat = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const shortDate = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`));

function note(entry: DueEntry) {
  const income = entry.kind === "inkomst";
  if (entry.status === "gezien") return income ? `Binnengekomen op ${shortDate(entry.seenOn!)} (op je afschrift)` : `Afgeschreven op ${shortDate(entry.seenOn!)} (op je afschrift)`;
  if (entry.status === "verstreken") return income ? `Verwacht op ${shortDate(entry.date)}, vanzelf aangevinkt` : `Op ${shortDate(entry.date)}, vanzelf aangevinkt`;
  if (entry.daysLeft === 0) return "Vandaag";
  if (entry.daysLeft === 1) return `Morgen (${shortDate(entry.date)})`;
  return `Over ${entry.daysLeft} dagen (${shortDate(entry.date)})`;
}

/** De vaste lasten en inkomsten met een vaste dag: vanzelf aangevinkt zodra die dag is geweest, bevestigd door je afschrift. */
export default function DueCard({ entries, anyPayDay }: { entries: DueEntry[]; anyPayDay: boolean }) {
  if (entries.length === 0) {
    return (
      <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="vaste-lasten">
        <h2 id="vaste-lasten" className="text-sm font-medium text-foreground">
          Vaste lasten deze maand
        </h2>
        <p className="mt-1 text-xs text-muted">
          {anyPayDay
            ? "Er komt deze maand niets met een vaste dag aan de beurt."
            : "Geef je vaste lasten, zoals huur en zorgverzekering, een vaste dag in Vast budget. Ze worden hier dan vanzelf aangevinkt als betaald."}{" "}
          <Link href="/dashboard/budget" className="text-[var(--huis-accent)] hover:underline">
            Naar Vast budget
          </Link>
        </p>
      </section>
    );
  }

  const done = entries.filter((e) => e.status !== "komt").length;

  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="vaste-lasten">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="vaste-lasten" className="text-sm font-medium text-foreground">
          Vaste lasten deze maand
        </h2>
        <span className="text-xs text-muted">
          {done} van {entries.length} aangevinkt
        </span>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {entries.map((e) => {
          const isDone = e.status !== "komt";
          return (
            <li key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                  isDone ? "border-transparent bg-accent text-white" : "border-border text-transparent"
                }`}
                role="img"
                aria-label={isDone ? (e.kind === "inkomst" ? "Binnen" : "Betaald") : "Nog niet"}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className={`truncate font-medium ${isDone ? "text-muted" : "text-foreground"}`}>{e.name}</p>
                <p className="truncate text-xs text-muted">{note(e)}</p>
              </div>
              <span className={`tabular shrink-0 font-semibold ${e.kind === "inkomst" ? "text-[var(--huis-groen)]" : isDone ? "text-muted" : "text-foreground"}`}>
                {e.kind === "inkomst" ? "+" : ""}
                {formatCurrency(e.amount)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
