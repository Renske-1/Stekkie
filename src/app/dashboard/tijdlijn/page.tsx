import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate, todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Tijdlijn" };

type TimelineEvent = {
  id: string;
  date: string;
  label: string;
  href: string;
  icon: string;
};

function TimelineIcon({ path }: { path: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

export default async function TijdlijnPage() {
  const supabase = await createClient();
  const [tasks, purchases, documents] = await Promise.all([
    supabase.from("planning_tasks").select("id, name, start_date, status"),
    supabase.from("purchases").select("id, item, created_at"),
    supabase.from("documents").select("id, name, created_at"),
  ]);

  const events: TimelineEvent[] = [];

  for (const t of tasks.data ?? []) {
    if (!t.start_date || t.status !== "klaar") continue;
    events.push({
      id: `planning-${t.id}`,
      date: t.start_date,
      label: `Klus: ${t.name}`,
      href: "/dashboard/planning",
      icon: NAV_ICON_PATHS.planning,
    });
  }

  for (const p of purchases.data ?? []) {
    events.push({
      id: `aankoop-${p.id}`,
      date: p.created_at,
      label: `Aankoop: ${p.item}`,
      href: "/dashboard/aankopen",
      icon: NAV_ICON_PATHS.aankopen,
    });
  }

  for (const d of documents.data ?? []) {
    events.push({
      id: `document-${d.id}`,
      date: d.created_at,
      label: `Document: ${d.name}`,
      href: "/dashboard/documenten",
      icon: NAV_ICON_PATHS.documenten,
    });
  }

  // Alles van vóór vandaag blijft buiten de Tijdlijn — de pagina toonde eerder ook oudere
  // klussen/aankopen/documenten die al bestonden voordat dit een "vanaf nu"-logboek werd.
  const vandaag = todayISO();
  const zichtbareEvents = events.filter((e) => e.date >= vandaag);

  zichtbareEvents.sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.tijdlijn}
        color="blue"
        title="Tijdlijn"
        subtitle="Afgeronde klussen, aankopen en documenten samen op datum, zodat je in één oogopslag ziet wat er wanneer is gebeurd."
      />

      {zichtbareEvents.length === 0 ? (
        <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">Nog geen gebeurtenissen.</p>
      ) : (
        <div className="rounded-xl bg-surface shadow-sm">
          <ul className="divide-y divide-border">
            {zichtbareEvents.map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-5 py-3">
                <TimelineIcon path={event.icon} />
                <Link
                  href={event.href}
                  className="min-w-0 flex-1 truncate text-sm text-foreground hover:text-[var(--huis-accent)] hover:underline"
                >
                  {event.label}
                </Link>
                <span className="shrink-0 text-xs text-muted">{formatDate(event.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
