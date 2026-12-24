import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import { NAV_COLOR_CLASSES, NAV_ICON_PATHS, type NavColor } from "@/lib/navigation";
import { relativeDay } from "@/lib/soon";

export type SoonItem = {
  key: string;
  date: string;
  title: string;
  amount?: number;
  income?: boolean;
  /** Het tijdstip van een afspraak. */
  time?: string;
  /** Alleen bij een taak: de uiterste datum is al voorbij. */
  late?: boolean;
  href: string;
  kind: "vast" | "agenda" | "maaltijd" | "taak" | "verjaardag" | "vuilnis";
};

const KIND: Record<SoonItem["kind"], { icon: string; color: NavColor; label: string }> = {
  vast: { icon: NAV_ICON_PATHS.budget, color: "gold", label: "wordt afgeschreven" },
  agenda: { icon: NAV_ICON_PATHS.agenda, color: "blue", label: "afspraak" },
  maaltijd: { icon: NAV_ICON_PATHS.maaltijden, color: "plum", label: "avondeten" },
  taak: { icon: NAV_ICON_PATHS.taken, color: "teal", label: "taak" },
  verjaardag: { icon: NAV_ICON_PATHS.verjaardagen, color: "plum", label: "jarig" },
  vuilnis: { icon: NAV_ICON_PATHS.vuilnis, color: "success", label: "wordt opgehaald" },
};

const SHOWN = 5;

function Row({ item, today }: { item: SoonItem; today: string }) {
  const kind = KIND[item.kind];
  const color = item.income ? "success" : kind.color;
  const label = item.income ? "komt binnen" : kind.label;
  return (
    <li>
      <Link href={item.href} className="flex min-h-14 items-center gap-3.5 py-1.5 hover:opacity-90">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${NAV_COLOR_CLASSES[color].badge}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={kind.icon} />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-extrabold text-foreground">{item.title}</span>
          <span className={`block text-sm ${item.late ? "text-danger" : "text-muted"}`}>
            {item.late ? "Taak, te laat" : `${relativeDay(item.date, today)}, ${label}`}
          </span>
        </span>
        {(item.amount !== undefined || item.time) && (
          <span className={`tabular shrink-0 text-sm font-extrabold ${item.income ? "text-[var(--huis-groen)]" : "text-foreground"}`}>
            {item.amount !== undefined ? `${item.income ? "+ " : ""}${formatCurrency(item.amount)}` : item.time}
          </span>
        )}
      </Link>
    </li>
  );
}

/** Wat er vandaag en de komende dagen speelt: avondeten, taken, afspraken, vuilnis en vaste lasten. */
export default function SoonCard({ items, today }: { items: SoonItem[]; today: string }) {
  const rest = items.slice(SHOWN);
  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="text-lg text-foreground">Komende dagen</h2>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-muted">
          Er staat niets op de planning. Geef je vaste lasten een vaste dag in{" "}
          <Link href="/dashboard/budget" className="text-[var(--huis-accent)] underline">
            Vast budget
          </Link>{" "}
          en zet afspraken in de{" "}
          <Link href="/dashboard/agenda" className="text-[var(--huis-accent)] underline">
            agenda
          </Link>
          , dan zie je ze hier.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col">
          {items.slice(0, SHOWN).map((item) => (
            <Row key={item.key} item={item} today={today} />
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <details>
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm text-[var(--huis-accent)] underline underline-offset-4">Laat nog {rest.length} zien</summary>
          <ul className="flex flex-col">
            {rest.map((item) => (
              <Row key={item.key} item={item} today={today} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
