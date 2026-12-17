import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { sanitizeLayout } from "@/lib/overviewLayout";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import OverviewLayoutForm from "./OverviewLayoutForm";
import OverviewPhotoForm from "../OverviewPhotoForm";
import { getOverviewPhotoUrl } from "../../actions";

export const metadata = { title: "Instellingen: overzicht" };

export default async function BeheerOverzichtPage() {
  const supabase = await createClient();
  const [{ data }, { data: household }] = await Promise.all([
    supabase.from("house_settings").select("overview_layout").maybeSingle(),
    supabase.from("household_settings").select("overview_photo_path").maybeSingle(),
  ]);
  const photoUrl = await getOverviewPhotoUrl(household?.overview_photo_path ?? null);

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.overzicht}
        color="accent"
        title="Overzicht"
        subtitle="Kies welke blokken je op Overzicht ziet en in welke volgorde, en zet er eventueel een eigen foto boven."
      />
      <OverviewLayoutForm initial={sanitizeLayout(data?.overview_layout)} />
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="text-sm font-semibold text-foreground">Foto bovenaan</h2>
          <p className="text-xs text-muted">Een eigen foto bovenaan je Overzicht, als je dat leuk vindt.</p>
        </div>
        <OverviewPhotoForm photoUrl={photoUrl} />
      </section>
    </div>
  );
}
