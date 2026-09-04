import { createClient } from "@/lib/supabase/server";
import { getDocumentUrl } from "./actions";
import UploadForm from "./UploadForm";
import DocumentenList from "./DocumentenList";

export default async function DocumentenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const withUrls = await Promise.all(
    rows.map(async (d) => ({ ...d, url: await getDocumentUrl(d.storage_path) })),
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Documenten</h1>
        <p className="text-sm text-muted">
          Contracten, garanties, offertes en andere nuttige bestanden op één plek.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Bestand uploaden</h2>
        <UploadForm />
      </div>

      <DocumentenList rows={withUrls} />
    </div>
  );
}
