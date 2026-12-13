import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, computeEffectiveNavGroups } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import BeheerForm from "../BeheerForm";

export const metadata = { title: "Instellingen: pagina's" };

export default async function BeheerPaginasPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("house_settings")
    .select("hidden_pages, nav_order, nav_groups, nav_labels, renovation_mode")
    .maybeSingle();

  const hiddenPages = settings?.hidden_pages ?? [];
  const groups = computeEffectiveNavGroups(
    {
      groups: settings?.nav_groups ?? undefined,
      order: settings?.nav_order ?? undefined,
      labels: settings?.nav_labels ?? undefined,
    },
    settings?.renovation_mode ?? false,
  );

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="success"
        title="Pagina's & navigatie"
        subtitle="Verberg pagina's die je niet gebruikt, sleep de volgorde, of maak eigen groepen en namen."
      />
      {!settings?.renovation_mode && (
        <p className="text-xs text-muted">
          De verbouwing-pagina&apos;s (Bouwkosten, Schenkingen, Bouwplanning, Inrichting, Bouwfoto&apos;s, Ideeën en
          Bouwmarktlijst) staan hier niet bij zolang &quot;Verbouwing/verhuizing&quot; uit staat.
        </p>
      )}
      <BeheerForm groups={groups} hiddenPages={hiddenPages} />
    </div>
  );
}
