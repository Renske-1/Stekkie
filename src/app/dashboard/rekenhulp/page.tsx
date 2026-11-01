import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { matchBudgetItems, type BudgetMatch } from "@/lib/rekenhulpMatch";
import { sanitizeProfile } from "@/lib/rekenhulpProfile";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import { BUDGET_TABS } from "@/lib/tabs";
import Rekenhulp from "./Rekenhulp";

export const metadata = { title: "Wat is normaal?" };

export default async function RekenhulpPage() {
  const supabase = await createClient();
  const [{ data: settings }, { data: items }, { data: sections }] = await Promise.all([
    supabase.from("household_settings").select("rekenhulp").maybeSingle(),
    supabase.from("budget_items").select("name, amount, frequency, months, is_estimate, section_id"),
    supabase.from("budget_sections").select("id, type"),
  ]);

  // Alleen uitgaven kunnen bij een regel horen; inkomsten blijven buiten beeld.
  const expenseSections = new Set((sections ?? []).filter((s) => s.type === "uitgaven").map((s) => s.id as string));
  const matches: Record<string, BudgetMatch> = matchBudgetItems(
    (items ?? [])
      .filter((i) => expenseSections.has(i.section_id as string))
      .map((i) => ({ name: i.name as string, amount: i.amount as number, frequency: i.frequency as string, months: i.months as number[] | null, is_estimate: i.is_estimate as boolean })),
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.rekenhulp}
        color="teal"
        title="Wat is normaal?"
        subtitle="Vul één keer je huishouden in en zie wat een realistisch bedrag is voor boodschappen, energie, vaste lasten, kinderen en meer, naast wat jij in Vast budget hebt staan."
      />
      <PageTabs tabs={BUDGET_TABS} active="/dashboard/rekenhulp" />
      <Rekenhulp initialProfile={sanitizeProfile(settings?.rekenhulp)} matches={matches} />
    </div>
  );
}
