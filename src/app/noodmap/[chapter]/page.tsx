import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getChapter } from "@/lib/noodmap";
import { loadNoodmapItems } from "@/lib/noodmapData";
import { requireViewer } from "@/lib/viewerSession";
import NoodmapBlock, { RevealAllButton, RevealProvider } from "@/app/dashboard/noodmap/NoodmapBlock";

export default async function NoodmapViewerChapterPage({ params }: { params: Promise<{ chapter: string }> }) {
  const viewer = await requireViewer();
  const chapter = getChapter((await params).chapter);
  // Een hoofdstuk dat niet voor deze persoon is aangevinkt bestaat voor hem of haar niet.
  if (!chapter || !viewer.chapters.includes(chapter.id)) notFound();

  const supabase = await createClient();
  const items = await loadNoodmapItems(supabase, { chapters: [chapter.id], decrypt: true });

  return (
    <RevealProvider>
      <div className="print:hidden">
        <Link href="/noodmap" className="text-sm text-muted hover:text-foreground">
          ← Alle onderdelen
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

      {chapter.blocks.map((block) => (
        <NoodmapBlock
          key={block.id}
          chapterId={chapter.id}
          block={block}
          editable={false}
          items={items.filter((i) => i.block === block.id).map((i) => ({ id: i.id, fields: i.fields, unreadable: i.unreadable }))}
        />
      ))}
    </RevealProvider>
  );
}
