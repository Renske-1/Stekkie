import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CHAPTERS, getChapter } from "@/lib/noodmap";
import { loadNoodmapItems } from "@/lib/noodmapData";
import { noodmapKey } from "@/lib/noodmapCrypto";
import NoodmapBlock, { RevealAllButton, RevealProvider } from "../NoodmapBlock";

export async function generateMetadata({ params }: { params: Promise<{ chapter: string }> }) {
  const chapter = getChapter((await params).chapter);
  return { title: chapter ? `${chapter.title} · Noodmap` : "Noodmap" };
}

export default async function NoodmapChapterPage({ params }: { params: Promise<{ chapter: string }> }) {
  const chapter = getChapter((await params).chapter);
  if (!chapter) notFound();

  const supabase = await createClient();
  const items = await loadNoodmapItems(supabase, { chapters: [chapter.id], decrypt: true });
  const index = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const previous = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];

  return (
    <RevealProvider>
      <div className="flex flex-col gap-6">
        <div className="print:hidden">
          <Link href="/dashboard/noodmap" className="text-sm text-muted hover:text-foreground">
            ← Noodmap
          </Link>
        </div>

        <header className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Hoofdstuk {chapter.number}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{chapter.title}</h1>
          <p className="max-w-2xl text-sm text-muted">{chapter.intro}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <RevealAllButton />
            <Link
              href={`/afdrukken?hoofdstuk=${chapter.id}`}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-black/5 print:hidden"
            >
              Printversie van dit hoofdstuk
            </Link>
          </div>
        </header>

        {!noodmapKey() && chapter.blocks.some((b) => b.fields.some((f) => f.secret)) && (
          <p className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-4 text-sm text-foreground">
            De versleuteling is nog niet ingesteld, dus gevoelige velden kunnen nu niet worden opgeslagen of gelezen.
          </p>
        )}

        {chapter.blocks.map((block) => (
          <NoodmapBlock
            key={block.id}
            chapterId={chapter.id}
            block={block}
            editable
            items={items.filter((i) => i.block === block.id).map((i) => ({ id: i.id, fields: i.fields, unreadable: i.unreadable }))}
          />
        ))}

        {chapter.tip && (
          <p className="rounded-xl border-l-4 border-nav-plum bg-surface p-4 text-sm text-muted shadow-sm">
            <span className="font-medium text-foreground">Goed om te weten: </span>
            {chapter.tip}
          </p>
        )}

        <nav className="flex justify-between gap-3 text-sm print:hidden" aria-label="Andere hoofdstukken">
          {previous ? (
            <Link href={`/dashboard/noodmap/${previous.id}`} className="text-[var(--huis-accent)] hover:underline">
              ← {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/dashboard/noodmap/${next.id}`} className="text-[var(--huis-accent)] hover:underline">
              {next.title} →
            </Link>
          )}
        </nav>
      </div>
    </RevealProvider>
  );
}
