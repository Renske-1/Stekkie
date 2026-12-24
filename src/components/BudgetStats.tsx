import { formatCurrency } from "@/lib/format";
import { type BudgetAmount, groupTotals, type BudgetSectionRow } from "@/lib/budget";
import StatCard, { StatGrid } from "@/components/ui/StatCard";

/** De maandbedragen, gelijk op Vast budget en op Overzicht. */
export default function BudgetStats({
  income,
  incomeHint,
  sections,
  items,
  month,
}: {
  income: number;
  incomeHint?: string;
  sections: BudgetSectionRow[];
  items: (BudgetAmount & { section_id: string; category?: string | null; is_estimate: boolean })[];
  month: number;
}) {
  const { totals, expenses } = groupTotals(sections, items, month);
  const saldo = income - expenses - totals.sparen;

  return (
    <StatGrid columns={4} compact>
      <StatCard label="Inkomen / maand" value={formatCurrency(income)} tone="positive" hint={incomeHint} />
      <StatCard label="Vaste lasten / maand" value={formatCurrency(expenses)} />
      <StatCard label="Sparen / maand" value={formatCurrency(totals.sparen)} tone="positive" />
      <StatCard
        label={`${saldo >= 0 ? "Overschot" : "Tekort"} / maand`}
        value={formatCurrency(Math.abs(saldo))}
        tone={saldo >= 0 ? "positive" : "negative"}
      />
    </StatGrid>
  );
}
