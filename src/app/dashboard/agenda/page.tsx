import { createClient } from "@/lib/supabase/server";
import { currentMonth, todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { monthGridRange, type AgendaEvent } from "@/lib/agenda";
import { parseExternalCalendar, providerOf, type ExternalOccurrence } from "@/lib/externalCalendar";
import { fetchFeedText } from "@/lib/feedFetch";
import PageHeader from "@/components/PageHeader";
import PeriodNav from "@/components/PeriodNav";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import AgendaView from "./AgendaView";
import AgendaLink from "./AgendaLink";
import AgendaFeeds from "./AgendaFeeds";
import { addDays } from "@/lib/format";
import { birthdayOccurrences, type Birthday } from "@/lib/birthdays";

export const metadata = { title: "Agenda" };

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = typeof params.maand === "string" ? params.maand : "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentMonth();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data, error }, { data: split }, { data: link }, { data: householdSettings }, { data: feedRows }] = await Promise.all([
    supabase.from("calendar_events").select("*").order("date", { ascending: true }).limit(2000),
    supabase.from("household_split").select("person1_name, person2_name").maybeSingle(),
    supabase.from("household_members").select("member_id, owner_id").maybeSingle(),
    supabase.from("household_settings").select("agenda_token").maybeSingle(),
    supabase.from("calendar_feeds").select("id, name, url").order("created_at"),
  ]);

  // Andere agenda's (alleen lezen): per agenda ophalen; een agenda die niet laadt mag de rest niet breken.
  const { gridStart, gridEnd } = monthGridRange(month);
  const feeds = feedRows ?? [];
  const loaded = await Promise.allSettled(
    feeds.map(async (feed) => parseExternalCalendar(await fetchFeedText(feed.url as string), feed.name as string, gridStart, gridEnd)),
  );
  const external: ExternalOccurrence[] = loaded.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  // Afspraken van de kinderen die zij met jullie delen, alleen-lezen naast de andere agenda's.
  const [{ data: kidRows }, { data: kidEventRows }, { data: birthdayRows }] = await Promise.all([
    supabase.from("kid_profiles").select("kid_id, name, emoji"),
    supabase.from("kid_events").select("*").eq("shared", true).lte("date", gridEnd).limit(1000),
    supabase.from("birthdays").select("id, name, month, day, birth_year, gift_budget, gift_idea"),
  ]);
  // Verjaardagen komen elk jaar terug; aanpassen doe je op de pagina Verjaardagen.
  external.push(...birthdayOccurrences((birthdayRows ?? []) as Birthday[], gridStart, gridEnd));
  const kidName = new Map((kidRows ?? []).map((k) => [k.kid_id as string, `${k.emoji} ${k.name}`]));
  for (const e of kidEventRows ?? []) {
    const last = (e.end_date as string | null) ?? (e.date as string);
    for (let d = (e.date as string) < gridStart ? gridStart : (e.date as string); d <= last && d <= gridEnd; d = addDays(d, 1)) {
      external.push({
        key: `kid-${e.id}-${d}`,
        date: d,
        title: e.title as string,
        allDay: Boolean(e.all_day),
        startTime: e.start_time ? String(e.start_time).slice(0, 5) : null,
        endTime: e.end_time ? String(e.end_time).slice(0, 5) : null,
        feedName: kidName.get(e.kid_id as string) ?? "Kind",
      });
    }
  }
  const feedErrors = feeds.filter((_, i) => loaded[i].status === "rejected").map((f) => f.name as string);

  // De eigenaar van het huishouden is persoon 1, de gekoppelde partner persoon 2 (zoals bij de kostenverdeler).
  const myPerson: "person1" | "person2" | null = link ? (link.owner_id === user?.id ? "person1" : "person2") : null;
  const names = {
    person1: split?.person1_name ?? "Persoon 1",
    person2: split?.person2_name ?? "Persoon 2",
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.agenda}
        color="accent"
        title="Agenda"
        subtitle="Gedeelde afspraken van jullie huishouden: voor jullie samen of voor één van jullie."
      />

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          De agenda is nog niet ingeschakeld: de tabel ontbreekt in de database.
        </p>
      ) : (
        <>
          <PeriodNav basePath="/dashboard/agenda" year={month.slice(0, 4)} month={month} />
          <AgendaView
            key={month}
            events={(data ?? []) as AgendaEvent[]}
            month={month}
            today={todayISO()}
            names={names}
            myPerson={myPerson}
            external={external}
            feedErrors={feedErrors}
            hasKids={(kidRows ?? []).length > 0}
          />

          <CollapsibleSection
            id="agenda-andere"
            title="Andere agenda's tonen"
            subtitle="Toon je iCloud-, Google- of Outlook-agenda in Stekkie."
            defaultCollapsed={feeds.length === 0}
          >
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <AgendaFeeds
                feeds={feeds.map((f) => ({ id: f.id as string, name: f.name as string, provider: providerOf(f.url as string) }))}
              />
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            id="agenda-koppelen"
            title="Koppelen met je telefoon of andere agenda"
            subtitle="Zet de Stekkie-agenda in iCloud, Google Agenda of Outlook."
            defaultCollapsed
          >
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <AgendaLink token={householdSettings?.agenda_token ?? null} />
            </div>
          </CollapsibleSection>
        </>
      )}
    </div>
  );
}
