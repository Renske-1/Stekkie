import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { sanitizeLayout } from "@/lib/overviewLayout";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import OverviewLayoutForm from "./OverviewLayoutForm";

export const metadata = { title: "Instellingen: overzicht aanpassen" };

export default async function BeheerOverzichtPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("house_settings").select("overview_layout").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.overzicht}
        color="accent"
        title="Overzicht aanpassen"
        subtitle="Kies welke blokken je op Overzicht ziet en in welke volgorde. Dit geldt voor je eigen account."
      />
      <OverviewLayoutForm initial={sanitizeLayout(data?.overview_layout)} />
    </div>
  );
}
