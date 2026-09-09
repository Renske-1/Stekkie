import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getDocumentUrl } from "./actions";
import UploadForm from "./UploadForm";
import DocumentenList from "./DocumentenList";

export default async function DocumentenPage() {
  const supabase = await createClient();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase.from("documents").select("*").order("created_at", { ascending: false }),
    supabase.from("house_settings").select("lock_code_hash").maybeSingle(),
  ]);

  const rows = data ?? [];
  const withUrls = await Promise.all(
    rows.map(async (d) => ({ ...d, url: await getDocumentUrl(d.storage_path) })),
  );
  const hasLockCode = !!settings?.lock_code_hash;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.documenten}
        color="blue"
        title="Documenten"
        subtitle="Contracten, garanties, offertes en andere nuttige bestanden op één plek."
      />

      <UploadForm />

      <DocumentenList rows={withUrls} hasLockCode={hasLockCode} />
    </div>
  );
}
