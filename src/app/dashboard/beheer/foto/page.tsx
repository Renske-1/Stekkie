import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import { getOverviewPhotoUrl } from "../../actions";
import OverviewPhotoForm from "../OverviewPhotoForm";

export const metadata = { title: "Instellingen: foto" };

export default async function BeheerFotoPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("household_settings").select("overview_photo_path").maybeSingle();
  const photoUrl = await getOverviewPhotoUrl(settings?.overview_photo_path ?? null);

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.fotos}
        color="plum"
        title="Foto op Overzicht"
        subtitle="Een eigen foto bovenaan je Overzicht-pagina, optioneel."
      />
      <OverviewPhotoForm photoUrl={photoUrl} />
    </div>
  );
}
