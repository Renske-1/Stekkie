import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { currentPeriod } from "@/lib/period";
import { getMonthStartDay } from "@/lib/monthStart";
import { isSeasonal, monthsLabel, plannedInMonth, sortItems, type BudgetSectionRow } from "@/lib/budget";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import { BUDGET_TABS } from "@/lib/tabs";
import BudgetStats from "@/components/BudgetStats";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import BudgetList from "./BudgetList";
import CostSplitCard from "./CostSplitCard";
import SharedLedger from "./SharedLedger";
import YearlyCostsCard from "./YearlyCostsCard";
import { yearlyCosts } from "@/lib/yearlyCosts";
import { loadPots } from "@/lib/potsData";
import PotsPanel from "./PotsPanel";

export const metadata = { title: "Vast budget" };

type BudgetItem = {
  id: string;
  section_id: string;
  name: string;
  amount: number;
  frequency: string;
  months?: number[] | null;
  pay_day?: number | null;
  is_estimate: boolean;
  sort_order?: number | null;
  category?: string | null;
};

export default async function BudgetPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ data }, { data: sectionData }, { data: splitData }, { data: expenseData }, { data: link }] =
    await Promise.all([
      supabase.from("budget_items").select("*").order("created_at", { ascending: true }),
      supabase.from("budget_sections").select("*").order("sort_order").order("created_at", { ascending: true }),
      supabase.from("household_split").select("*").maybeSingle(),
      supabase.from("shared_expenses").select("*").order("date", { ascending: false }),
      supabase.from("household_members").select("member_id, owner_id").maybeSingle(),
    ]);

  // De eigenaar van het huishouden is persoon 1, de gekoppelde partner persoon 2.
  const myPerson: "person1" | "person2" | null = link ? (link.owner_id === user?.id ? "person1" : "person2") : null;

  const sharedExpenses = expenseData ?? [];

  const items = sortItems((data ?? []) as BudgetItem[]);
  const sections = (sectionData ?? []) as BudgetSectionRow[];
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const split = {
    person1_name: splitData?.person1_name ?? "Persoon 1",
    person1_income: splitData?.person1_income ?? 0,
    person2_name: splitData?.person2_name ?? "Persoon 2",
    person2_income: splitData?.person2_income ?? 0,
    method: (splitData?.method ?? "inkomen") as "inkomen" | "gelijk",
  };

  const startDay = await getMonthStartDay(supabase);
  const month = Number(currentPeriod(todayISO(), startDay).slice(5));
  const pots = await loadPots(supabase, sections, items, startDay);
  const seasonalIncome = items.filter((i) => isSeasonal(i) && !i.is_estimate && sectionById.get(i.section_id)?.type === "inkomsten");

  const monthlyBySection: Record<string, number> = {};
  for (const item of items) {
    if (!item.is_estimate) monthlyBySection[item.section_id] = (monthlyBySection[item.section_id] ?? 0) + plannedInMonth(item, month);
  }
  const sumWhere = (predicate: (section: BudgetSectionRow) => boolean) =>
    sections.filter(predicate).reduce((sum, s) => sum + (monthlyBySection[s.id] ?? 0), 0);
  const totaalInkomen = sumWhere((s) => s.type === "inkomsten");
  const totaalUitgaven = sumWhere((s) => s.type === "uitgaven" && s.role !== "sparen");

  const yearly = yearlyCosts(
    items,
    Object.fromEntries(sections.map((s) => [s.id, { type: s.type, role: s.role }])),
    month,
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.budget}
        color="accent"
        title="Vast budget"
        subtitle="Je vaste, maandelijkse inkomsten en uitgaven — het basisplan, automatisch omgerekend naar een maandbedrag."
      />

      <PageTabs tabs={BUDGET_TABS} active="/dashboard/budget" />

      <BudgetStats
        income={totaalInkomen}
        incomeHint={
          seasonalIncome.length > 0
            ? `Telt ook ${seasonalIncome.map((i) => `${i.name} (alleen ${monthsLabel(i.months!)})`).join(", ")} mee in de gekozen maanden`
            : undefined
        }
        sections={sections}
        items={items}
        month={month}
      />

      {pots?.some((p) => p.perMonth > 0 || p.state) && (
        <CollapsibleSection id="potjes" title="Potjes" subtitle="Wat je opzij hebt gezet, wat eruit is gegaan en wat er nog in zit.">
          <PotsPanel pots={pots} />
        </CollapsibleSection>
      )}

      <CollapsibleSection
        id="kostenverdeler"
        title="Kostenverdeler"
        subtitle="Alleen relevant als je de kosten met iemand anders deelt."
        defaultCollapsed
      >
        <div className="flex flex-col gap-4">
          <CostSplitCard totaalUitgaven={totaalUitgaven} split={split} myPerson={myPerson} />
          <SharedLedger split={split} expenses={sharedExpenses} myPerson={myPerson} />
        </div>
      </CollapsibleSection>

      {yearly.entries.length > 0 && (
        <CollapsibleSection
          id="jaarlijkse-kosten"
          title="Jaarlijkse kosten spreiden"
          subtitle="Kosten die niet elke maand komen, en wat je per maand opzij moet zetten."
          defaultCollapsed
        >
          <YearlyCostsCard entries={yearly.entries} reservePerMonth={yearly.reservePerMonth} />
        </CollapsibleSection>
      )}

      <BudgetList sections={sections} items={items} month={month} />
    </div>
  );
}
