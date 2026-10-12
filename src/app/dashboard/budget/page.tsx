import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { monthlyAmount, type BudgetSectionRow } from "@/lib/budget";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import BudgetList from "./BudgetList";
import CostSplitCard from "./CostSplitCard";
import SharedLedger from "./SharedLedger";

export const metadata = { title: "Vast budget" };

type BudgetItem = {
  id: string;
  section_id: string;
  name: string;
  amount: number;
  frequency: string;
  is_estimate: boolean;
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

  const items = (data ?? []) as BudgetItem[];
  const sections = (sectionData ?? []) as BudgetSectionRow[];
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const split = {
    person1_name: splitData?.person1_name ?? "Persoon 1",
    person1_income: splitData?.person1_income ?? 0,
    person2_name: splitData?.person2_name ?? "Persoon 2",
    person2_income: splitData?.person2_income ?? 0,
    method: (splitData?.method ?? "inkomen") as "inkomen" | "gelijk",
  };

  const monthlyFor = (predicate: (item: BudgetItem, section: BudgetSectionRow | undefined) => boolean) =>
    items
      .filter((item) => predicate(item, sectionById.get(item.section_id)))
      .reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

  const totaalInkomen = monthlyFor((item, s) => s?.type === "inkomsten" && !item.is_estimate);
  const totaalSparen = monthlyFor((item, s) => s?.role === "sparen" && !item.is_estimate);
  const totaalUitgaven = monthlyFor((item, s) => s?.type === "uitgaven" && s.role !== "sparen" && !item.is_estimate);
  const saldo = totaalInkomen - totaalSparen - totaalUitgaven;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.budget}
        color="accent"
        title="Vast budget"
        subtitle="Je vaste, maandelijkse inkomsten en uitgaven — het basisplan, automatisch omgerekend naar een maandbedrag."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Inkomen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalInkomen)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Sparen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalSparen)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Uitgaven / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalUitgaven)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">{saldo >= 0 ? "Overschot" : "Tekort"} / maand</p>
          <p className={`mt-1 text-xl font-semibold ${saldo >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}`}>
            {formatCurrency(saldo)}
          </p>
        </div>
      </div>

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

      <BudgetList sections={sections} items={items} />
    </div>
  );
}
