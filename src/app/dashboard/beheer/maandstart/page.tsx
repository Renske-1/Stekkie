import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { getMonthStartDay } from "@/lib/monthStart";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import MonthStartForm from "./MonthStartForm";

export const metadata = { title: "Instellingen: maandstart" };

export default async function BeheerMaandstartPage() {
  const supabase = await createClient();
  const startDay = await getMonthStartDay(supabase);

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.agenda}
        color="blue"
        title="Begin van je maand"
        subtitle="Komt je inkomen rond de 20e binnen? Laat je maand dan op die dag beginnen, zodat alles klopt met hoe jullie echt rondkomen."
      />
      <MonthStartForm startDay={startDay} />
    </div>
  );
}
