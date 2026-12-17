import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, computeNavSections } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import BeheerForm from "../BeheerForm";

export const metadata = { title: "Instellingen: pagina's" };

export default async function BeheerPaginasPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("house_settings")
    .select("hidden_pages, nav_order, nav_labels, renovation_mode")
    .maybeSingle();

  const hiddenPages = settings?.hidden_pages ?? [];
  // Zonder hiddenPages: verborgen pagina's moeten hier juist zichtbaar blijven, om ze weer aan te zetten.
  const sections = computeNavSections(
    { order: settings?.nav_order ?? undefined, labels: settings?.nav_labels ?? undefined },
    settings?.renovation_mode ?? false,
  );

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="success"
        title="Pagina's & tabbladen"
        subtitle="Elke knop in het menu heeft een paar tabbladen. Verberg wat je niet gebruikt, geef een eigen naam of sleep de volgorde."
      />
      {!settings?.renovation_mode && (
        <p className="text-xs text-muted">
          De knop Bouw (Bouwkosten, Schenkingen, Bouwplanning, Inrichting, Bouwfoto&apos;s, Ideeën en
          Bouwmarktlijst) staat hier niet bij zolang &quot;Verbouwing/verhuizing&quot; uit staat.
        </p>
      )}
      <BeheerForm groups={sections} hiddenPages={hiddenPages} />
    </div>
  );
}
