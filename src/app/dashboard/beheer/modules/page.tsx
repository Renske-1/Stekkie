import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { enabledModules } from "@/lib/modules";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ModulesForm from "./ModulesForm";

export const metadata = { title: "Instellingen: wat wil je gebruiken" };

export default async function BeheerModulesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("house_settings").select("hidden_pages, renovation_mode").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="success"
        title="Wat wil je gebruiken?"
        subtitle="Kies de onderdelen die je nodig hebt. De rest verdwijnt uit je menu, zodat het overzichtelijk blijft. Je gegevens blijven bewaard."
      />
      <ModulesForm enabled={enabledModules(data?.hidden_pages as string[] | null)} renovation={Boolean(data?.renovation_mode)} />
    </div>
  );
}
