import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import {
  BUDGET_SECTIONS,
  BUDGET_SECTION_LABEL,
  FREQUENTIE_LABEL,
  EXPENSE_SECTIONS,
  monthlyAmount,
} from "@/lib/budget";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { addBudgetItem } from "./actions";
import BudgetList from "./BudgetList";
import CostSplitCard from "./CostSplitCard";

type BudgetItem = {
  id: string;
  section: string;
  name: string;
  amount: number;
  frequency: string;
};

export default async function BudgetPage() {
  const supabase = await createClient();
  const [{ data }, { data: splitData }] = await Promise.all([
    supabase.from("budget_items").select("*").order("created_at", { ascending: true }),
    supabase.from("household_split").select("*").maybeSingle(),
  ]);

  const items = (data ?? []) as BudgetItem[];
  const split = {
    person1_name: splitData?.person1_name ?? "Persoon 1",
    person1_income: splitData?.person1_income ?? 0,
    person2_name: splitData?.person2_name ?? "Persoon 2",
    person2_income: splitData?.person2_income ?? 0,
    method: (splitData?.method ?? "inkomen") as "inkomen" | "gelijk",
  };

  const sectionTotal = (section: string) =>
    items
      .filter((item) => item.section === section)
      .reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

  const totaalInkomen = sectionTotal("inkomen");
  const totaalSparen = sectionTotal("sparen");
  const totaalUitgaven = EXPENSE_SECTIONS.reduce((sum, s) => sum + sectionTotal(s), 0);
  const saldo = totaalInkomen - totaalSparen - totaalUitgaven;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Vast budget</h1>
        <p className="text-sm text-muted">
          Terugkerende inkomsten en uitgaven, automatisch omgerekend naar een maandbedrag.
        </p>
      </div>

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

      <CostSplitCard totaalUitgaven={totaalUitgaven} split={split} />

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe post toevoegen</h2>
        <form action={addBudgetItem} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Select label="Categorie" name="section" required>
            {BUDGET_SECTIONS.map((s) => (
              <option key={s} value={s}>
                {BUDGET_SECTION_LABEL[s]}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Input label="Naam" name="name" required />
          </div>
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Select label="Frequentie" name="frequency" required>
            {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Button type="submit" className="sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <BudgetList items={items} />
    </div>
  );
}
