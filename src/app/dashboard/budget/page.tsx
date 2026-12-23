import { createClient } from "@/lib/supabase/server";
import { formatCurrency, todayISO } from "@/lib/format";
import { currentPeriod } from "@/lib/period";
import { getMonthStartDay } from "@/lib/monthStart";
import { isBufferSection, isMaintenanceSection, isRealExpense, isSeasonal, monthsLabel, plannedInMonth, sortItems, type BudgetSectionRow } from "@/lib/budget";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/ui/PageTabs";
import { BUDGET_TABS } from "@/lib/tabs";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import BudgetList from "./BudgetList";
import CostSplitCard from "./CostSplitCard";
import SharedLedger from "./SharedLedger";
import YearlyCostsCard from "./YearlyCostsCard";
import { yearlyCosts } from "@/lib/yearlyCosts";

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

  const month = Number(currentPeriod(todayISO(), await getMonthStartDay(supabase)).slice(5));
  const seasonalIncome = items.filter((i) => isSeasonal(i) && !i.is_estimate && sectionById.get(i.section_id)?.type === "inkomsten");

  const monthlyFor = (predicate: (item: BudgetItem, section: BudgetSectionRow | undefined) => boolean) =>
    items
      .filter((item) => predicate(item, sectionById.get(item.section_id)))
      .reduce((sum, item) => sum + plannedInMonth(item, month), 0);

  const totaalInkomen = monthlyFor((item, s) => s?.type === "inkomsten" && !item.is_estimate);
  const totaalSparen = monthlyFor((item, s) => s?.role === "sparen" && !item.is_estimate);
  const totaalUitgaven = monthlyFor((item, s) => isRealExpense(s) && !item.is_estimate);
  const totaalBuffer = monthlyFor((item, s) => isBufferSection(s) && !item.is_estimate);
  const totaalOnderhoud = monthlyFor((item, s) => isMaintenanceSection(s) && !item.is_estimate);
  const heeftBuffer = sections.some(isBufferSection);
  const heeftOnderhoud = sections.some(isMaintenanceSection);
  const saldo = totaalInkomen - totaalSparen - totaalUitgaven - totaalOnderhoud - totaalBuffer;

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

      <StatGrid columns={heeftBuffer && heeftOnderhoud ? 3 : heeftBuffer || heeftOnderhoud ? 5 : 4}>
        <StatCard
          label="Inkomen / maand"
          value={formatCurrency(totaalInkomen)}
          tone="positive"
          hint={
            seasonalIncome.length > 0
              ? `Telt ook ${seasonalIncome.map((i) => `${i.name} (alleen ${monthsLabel(i.months!)})`).join(", ")} mee in de gekozen maanden`
              : undefined
          }
        />
        <StatCard label="Sparen / maand" value={formatCurrency(totaalSparen)} tone="positive" />
        <StatCard label={heeftBuffer || heeftOnderhoud ? "Echte uitgaven / maand" : "Uitgaven / maand"} value={formatCurrency(totaalUitgaven)} />
        {heeftOnderhoud && <StatCard label="Onderhoud / maand" value={formatCurrency(totaalOnderhoud)} />}
        {heeftBuffer && <StatCard label="Buffer / maand" value={formatCurrency(totaalBuffer)} tone="muted" />}
        <StatCard
          label={`${saldo >= 0 ? "Overschot" : "Tekort"} / maand`}
          value={formatCurrency(Math.abs(saldo))}
          tone={saldo >= 0 ? "positive" : "negative"}
        />
      </StatGrid>

      <CollapsibleSection
        id="kostenverdeler"
        title="Kostenverdeler"
        subtitle="Alleen relevant als je de kosten met iemand anders deelt."
        defaultCollapsed
      >
        <div className="flex flex-col gap-4">
          <CostSplitCard totaalUitgaven={totaalUitgaven + totaalOnderhoud + totaalBuffer} split={split} myPerson={myPerson} />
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
