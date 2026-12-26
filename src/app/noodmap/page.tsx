import Link from "next/link";
import { CHAPTERS } from "@/lib/noodmap";
import { requireViewer } from "@/lib/viewerSession";

export const metadata = { title: "Overzicht" };

export default async function NoodmapHomePage() {
  const viewer = await requireViewer();
  const chapters = CHAPTERS.filter((c) => viewer.chapters.includes(c.id));

  return (
    <>
      <header className="fade-up flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Hoi {viewer.name}</h1>
        <p className="max-w-2xl text-base text-muted">
          Hier staat wat je nodig hebt om te kunnen helpen. Neem de tijd. Je kunt alles rustig lezen; aanpassen kan alleen door degene die je deze toegang gaf.
        </p>
      </header>

      {chapters.length === 0 ? (
        <p className="rounded-2xl bg-surface p-5 text-sm text-muted shadow-sm">Er is nog niets voor je klaargezet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {chapters.map((chapter) => (
            <Link
              key={chapter.id}
              href={`/noodmap/${chapter.id}`}
              className="hover-lift flex items-start gap-4 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-black/5"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-nav-violet/12 text-nav-violet">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={chapter.icon} />
                </svg>
              </span>
              <span>
                <span className="block text-base font-semibold text-foreground">{chapter.title}</span>
                <span className="mt-1 block text-sm text-muted">{chapter.subtitle}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
