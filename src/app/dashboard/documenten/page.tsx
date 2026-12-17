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
    <DocumentenGate
      hasLockCode={hasLockCode}
      header={
        <PageHeader
          icon={NAV_ICON_PATHS.documenten}
          color="blue"
          title="Documenten"
          subtitle="Offertes, facturen, handleidingen en andere belangrijke bestanden op één plek."
        />
      }
    />
  );
}
