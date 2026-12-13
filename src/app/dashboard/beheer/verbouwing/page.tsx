import { createClient } from "@/lib/supabase/server";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import RenovationModeForm from "../RenovationModeForm";

export const metadata = { title: "Instellingen: verbouwing" };

export default async function BeheerVerbouwingPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("house_settings").select("renovation_mode").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.verbouwing}
        color="gold"
        title="Verbouwing of verhuizing"
        subtitle="Extra pagina's voor wie op dit moment aan het (ver)bouwen of verhuizen is."
      />
      <RenovationModeForm renovationMode={settings?.renovation_mode ?? false} />
    </div>
  );
}
