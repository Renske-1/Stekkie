import { createClient } from "@/lib/supabase/server";
import PageTabs from "@/components/ui/PageTabs";
import { BOEKJE_TABS, visibleTabs } from "@/lib/tabs";

/** De tabbladen van het Huishoudboekje; Extra inkomsten verdwijnt als je dat onderdeel hebt uitgezet. */
export default async function BoekjeTabs({ active }: { active: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("house_settings").select("hidden_pages").maybeSingle();
  return <PageTabs tabs={visibleTabs(BOEKJE_TABS, data?.hidden_pages as string[] | null)} active={active} />;
}
