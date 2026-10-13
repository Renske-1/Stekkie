import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { CHAPTERS, chapterProgress } from "@/lib/noodmap";
import { loadNoodmapItems } from "@/lib/noodmapData";
import { noodmapKey } from "@/lib/noodmapCrypto";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/ui/Card";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import { CreateViewerForm, ViewerList, type ViewerRow } from "./ViewerAccess";

export const metadata = { title: "Noodmap" };

export default async function NoodmapPage() {
  const supabase = await createClient();
  const [items, { data: viewerRows, error }, { data: partner }] = await Promise.all([
    loadNoodmapItems(supabase),
    supabase.from("noodmap_viewers").select("viewer_id, name, relation, username, chapters").order("created_at"),
    supabase.from("household_members").select("member_id").maybeSingle(),
  ]);

  const progress = CHAPTERS.map((c) => ({ chapter: c, ...chapterProgress(c, items) }));
  const totalBlocks = progress.reduce((sum, p) => sum + p.total, 0);
  const filledBlocks = progress.reduce((sum, p) => sum + p.filled, 0);
  const pct = totalBlocks > 0 ? Math.round((filledBlocks / totalBlocks) * 100) : 0;
  const viewers = (viewerRows ?? []) as ViewerRow[];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.noodmap}
        color="plum"
        title="Noodmap"
        subtitle="Alles wat je partner, kinderen of een vertrouwd persoon moet weten als jij er even niet bent, rustig op één plek."
      />

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">De noodmap is nog niet ingeschakeld: de tabellen ontbreken in de database.</p>
      ) : (
        <>
          {!noodmapKey() && (
            <p className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-4 text-sm text-foreground">
              De versleuteling is nog niet ingesteld. Gevoelige gegevens (BSN, IBAN, medisch, wensen) kunnen daarom nog niet worden opgeslagen.
            </p>
          )}

          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-base font-semibold text-foreground">Een noodmap is geen map vol angst</h2>
              <p className="mt-1 text-sm text-muted">
                Het is een cadeau aan je gezin: geen zoeken, gokken of twijfelen op een moment dat dat er niet bij kan. Vul het stap voor stap in,
                het hoeft niet vandaag af.
              </p>
            </div>
            <div className="w-full sm:w-56">
              <p className="tabular text-2xl font-semibold tracking-tight text-foreground">{pct}%</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-[#2b6f66]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">
                {filledBlocks} van {totalBlocks} onderdelen ingevuld
              </p>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-base font-semibold text-foreground">Voor in je map: de printversie</h2>
              <p className="mt-1 text-sm text-muted">
                Een rustig vormgegeven map met omslag, voorwoord, tussenbladen per hoofdstuk en invulbladen. Print hem ingevuld, of blanco om met de hand
                in te vullen, en bewaar hem in een ordner.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/afdrukken"
                className="rounded-xl bg-gradient-to-b from-accent to-accent-dark px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:shadow-md hover:brightness-105"
              >
                Ingevuld bekijken
              </Link>
              <Link href="/afdrukken?modus=blanco" className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-black/5">
                Blanco bekijken
              </Link>
            </div>
          </Card>

          <section aria-labelledby="hoofdstukken" className="flex flex-col gap-4">
            <h2 id="hoofdstukken" className="sr-only">
              Hoofdstukken
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {progress.map(({ chapter, total, filled }) => (
                <Link
                  key={chapter.id}
                  href={`/dashboard/noodmap/${chapter.id}`}
                  className="hover-lift flex flex-col gap-3 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-black/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-nav-plum/12 text-nav-plum">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d={chapter.icon} />
                      </svg>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        filled === total ? "bg-[var(--huis-groen)]/12 text-[var(--huis-groen)]" : filled > 0 ? "bg-yellow-500/15 text-yellow-700" : "bg-black/5 text-muted"
                      }`}
                    >
                      {filled === total ? "Compleet" : filled > 0 ? `${filled} van ${total}` : "Nog leeg"}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Hoofdstuk {chapter.number}</p>
                    <h3 className="text-base font-semibold text-foreground">{chapter.title}</h3>
                    <p className="mt-1 text-sm text-muted">{chapter.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <Card className="flex flex-col gap-1 border-l-4 border-nav-plum">
            <h2 className="text-sm font-semibold text-foreground">Wachtwoorden en pincodes horen hier niet in</h2>
            <p className="text-sm text-muted">
              Noteer alleen waar veilige toegang is geregeld, bijvoorbeeld in een wachtwoordmanager. BSN, IBAN en medische gegevens worden
              versleuteld bewaard en zijn pas zichtbaar als je op &quot;Tonen&quot; klikt.
            </p>
          </Card>

          <CollapsibleSection
            id="noodmap-toegang"
            title="Wie mag de noodmap lezen?"
            subtitle={`Je partner ziet alles${partner ? "" : " zodra jullie gekoppeld zijn"}. Anderen krijgen een eigen inlog waarmee ze alleen mogen lezen.`}
          >
            <Card className="flex flex-col gap-6">
              <ViewerList viewers={viewers} />
              <div className="border-t border-border pt-4">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Iemand toegang geven</h3>
                <CreateViewerForm />
              </div>
            </Card>
          </CollapsibleSection>
        </>
      )}
    </div>
  );
}
