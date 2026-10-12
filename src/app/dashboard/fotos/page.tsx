import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getPhotoUrl } from "./actions";
import UploadForm from "./UploadForm";
import FotosList from "./FotosList";

export const metadata = { title: "Bouwfoto's" };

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
      <PageHeader
        icon={NAV_ICON_PATHS.fotos}
        color="plum"
        title="Bouwfoto&apos;s"
        subtitle="Album met foto&apos;s en pdf&apos;s (bijv. tekeningen) van de bouw en verbouwing."
      />

      <UploadForm />

      <FotosList rows={photosWithUrls} />

      <datalist id="fotomappen">
        {folders.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </div>
  );
}
