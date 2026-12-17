import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { providerOf } from "@/lib/externalCalendar";
import AgendaFeeds from "@/app/dashboard/agenda/AgendaFeeds";
import AgendaLink from "@/app/dashboard/agenda/AgendaLink";
import BeheerSubpageHeader from "../BeheerSubpageHeader";

export const metadata = { title: "Instellingen: agenda's koppelen" };

/** Andere agenda's in Stekkie tonen, en de Stekkie-agenda in je telefoon zetten. Staat hier zodat de Agenda zelf rustig blijft. */
export default async function BeheerAgendaPage() {
  const supabase = await createClient();
  const [{ data: feedRows }, { data: householdSettings }] = await Promise.all([
    supabase.from("calendar_feeds").select("id, name, url").order("created_at"),
    supabase.from("household_settings").select("agenda_token").maybeSingle(),
  ]);
  const feeds = feedRows ?? [];

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.agenda}
        color="blue"
        title="Agenda's koppelen"
        subtitle="Toon je iCloud-, Google- of Outlook-agenda in Stekkie, of zet de Stekkie-agenda in je telefoon."
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">Andere agenda&apos;s tonen in Stekkie</h2>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <AgendaFeeds
            feeds={feeds.map((f) => ({ id: f.id as string, name: f.name as string, provider: providerOf(f.url as string) }))}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">Stekkie-agenda in je telefoon of andere agenda</h2>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <AgendaLink token={householdSettings?.agenda_token ?? null} />
        </div>
      </section>
    </div>
  );
}
