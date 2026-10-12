import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import DocumentenGate from "./DocumentenGate";

export const metadata = { title: "Documenten" };

export default async function DocumentenPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("house_settings").select("lock_code_hash").maybeSingle();
  const hasLockCode = !!settings?.lock_code_hash;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.documenten}
        color="blue"
        title="Documenten"
        subtitle="Contracten, garanties, offertes en andere nuttige bestanden op één plek."
      />

      <DocumentenGate hasLockCode={hasLockCode} />
    </div>
  );
}
