import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentKid } from "@/lib/kidSession";
import { getCurrentViewer } from "@/lib/viewerSession";
import { CHAPTERS, getChapter } from "@/lib/noodmap";
import { loadNoodmapItems } from "@/lib/noodmapData";
import NoodmapPrintDocument, { type PrintMode } from "@/components/noodmap/PrintDocument";
import PrintToolbar from "./PrintToolbar";

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AfdrukkenPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;

  if (await getCurrentKid()) redirect("/kind");
  const viewer = await getCurrentViewer();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Een vertrouwd persoon print alleen de onderdelen die voor hem of haar zijn klaargezet.
  const allowed = viewer ? CHAPTERS.filter((c) => viewer.chapters.includes(c.id)) : CHAPTERS;
  const requested = first(params.hoofdstuk);
  const single = requested ? getChapter(requested) : null;
  const chapters = single && allowed.some((c) => c.id === single.id) ? [single] : allowed;

  const mode: PrintMode = first(params.modus) === "blanco" ? "blanco" : "ingevuld";
  const includeSecrets = mode === "ingevuld" && first(params.gevoelig) === "1";

  const items = mode === "ingevuld" ? await loadNoodmapItems(supabase, { chapters: chapters.map((c) => c.id), decrypt: includeSecrets }) : [];

  // "Noodmap van Renske en Tom", als de namen bekend zijn.
  const { data: split } = viewer ? { data: null } : await supabase.from("household_split").select("person1_name, person2_name").maybeSingle();
  const names = [split?.person1_name, split?.person2_name].map((n) => String(n ?? "").trim()).filter((n) => n && !/^persoon [12]$/i.test(n));
  const title = names.length > 0 ? `Noodmap van ${names.join(" en ")}` : "Onze noodmap";
  const updated = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date());

  return (
    <>
      <PrintToolbar
        backHref={viewer ? "/noodmap" : "/dashboard/noodmap"}
        mode={mode}
        includeSecrets={includeSecrets}
        chapterId={chapters.length === 1 && allowed.length > 1 ? chapters[0].id : null}
        chapterTitle={chapters.length === 1 ? chapters[0].title : null}
        canSecrets
      />
      <NoodmapPrintDocument
        chapters={chapters}
        items={items.map((i) => ({ block: i.block, fields: i.fields }))}
        mode={mode}
        includeSecrets={includeSecrets}
        title={title}
        updated={updated}
        wholeMap={chapters.length === allowed.length}
      />
    </>
  );
}
