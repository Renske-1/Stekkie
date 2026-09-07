import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";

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
  const [tasks, purchases, photos, documents] = await Promise.all([
    supabase.from("planning_tasks").select("id, name, start_date"),
    supabase.from("purchases").select("id, item, created_at"),
    supabase.from("photos").select("id, caption, taken_on, created_at"),
    supabase.from("documents").select("id, name, created_at"),
  ]);

  const events: TimelineEvent[] = [];

  for (const t of tasks.data ?? []) {
    if (!t.start_date) continue;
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

  for (const f of photos.data ?? []) {
    events.push({
      id: `foto-${f.id}`,
      date: f.taken_on ?? f.created_at,
      label: `Foto: ${f.caption ?? "Bouwfoto"}`,
      href: "/dashboard/fotos",
      icon: NAV_ICON_PATHS.fotos,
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

  events.sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.tijdlijn}
        color="blue"
        title="Tijdlijn"
        subtitle="Planning, aankopen, foto&apos;s en documenten samen op datum, zodat je in één oogopslag ziet wat er wanneer is gebeurd."
      />

      {events.length === 0 ? (
        <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">Nog geen gebeurtenissen.</p>
      ) : (
        <div className="rounded-xl bg-surface shadow-sm">
          <ul className="divide-y divide-border">
            {events.map((event) => (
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
