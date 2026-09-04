import { createClient } from "@/lib/supabase/server";
import { getPhotoUrl } from "./actions";
import UploadForm from "./UploadForm";
import FotosList from "./FotosList";

export default async function FotosPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("photos")
    .select("*")
    .order("taken_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const photosWithUrls = await Promise.all(
    rows.map(async (p) => ({ ...p, url: await getPhotoUrl(p.storage_path) })),
  );

  const folders = [...new Set(rows.map((p) => p.folder).filter((f): f is string => !!f))].sort();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Bouwfoto&apos;s</h1>
        <p className="text-sm text-muted">
          Album met foto&apos;s en pdf&apos;s (bijv. tekeningen) van de bouw en verbouwing.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Foto&apos;s uploaden</h2>
        <UploadForm />
      </div>

      <FotosList rows={photosWithUrls} />

      <datalist id="fotomappen">
        {folders.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </div>
  );
}
