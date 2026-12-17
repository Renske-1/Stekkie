import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, computeNavSections } from "@/lib/navigation";
import { enabledModules } from "@/lib/modules";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ModulesForm from "../modules/ModulesForm";
import BeheerForm from "../BeheerForm";

export const metadata = { title: "Instellingen: wat zie je in Stekkie" };

/** Welke onderdelen aan staan (ook de verbouwing), en voor wie het precies wil: namen en volgorde van de tabbladen. */
export default async function BeheerOnderdelenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("house_settings")
    .select("hidden_pages, renovation_mode, nav_order, nav_labels")
    .maybeSingle();
  const hidden = (data?.hidden_pages as string[] | null) ?? [];
  const sections = computeNavSections(
    { order: data?.nav_order ?? undefined, labels: data?.nav_labels ?? undefined },
    Boolean(data?.renovation_mode),
    hidden,
  );

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="success"
        title="Wat zie je in Stekkie"
        subtitle="Kies de onderdelen die je gebruikt. De rest verdwijnt uit je menu; je gegevens blijven bewaard."
      />
      <ModulesForm enabled={enabledModules(hidden)} renovation={Boolean(data?.renovation_mode)} />
      <CollapsibleSection
        id="onderdelen-tabbladen"
        title="Tabbladen hernoemen of herschikken"
        subtitle="Geef een tabblad een eigen naam of sleep de volgorde."
        defaultCollapsed
      >
        <BeheerForm groups={sections} />
      </CollapsibleSection>
    </div>
  );
}
