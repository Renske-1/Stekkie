import { formatCurrency } from "@/lib/format";
import { type BudgetAmount, groupTotals, SECTION_GROUP_LABEL, type BudgetSectionRow } from "@/lib/budget";
import StatCard, { StatGrid } from "@/components/ui/StatCard";

/** De maandbedragen per kopje, gelijk op Vast budget en op Overzicht. */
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
  const { totals, present, split } = groupTotals(sections, items, month);
  const saldo = income - totals.vast - totals.reservering - totals.onderhoud - totals.buffer - totals.sparen;
  const extra = (["reservering", "onderhoud", "buffer"] as const).filter((g) => present.has(g));

  return (
    <StatGrid columns={extra.length === 1 ? 5 : extra.length === 2 ? 3 : 4}>
      <StatCard label="Inkomen / maand" value={formatCurrency(income)} tone="positive" hint={incomeHint} />
      <StatCard label={split ? "Vaste lasten / maand" : "Uitgaven / maand"} value={formatCurrency(totals.vast)} />
      {extra.map((group) => (
        <StatCard key={group} label={`${SECTION_GROUP_LABEL[group]} / maand`} value={formatCurrency(totals[group])} />
      ))}
      <StatCard label="Sparen / maand" value={formatCurrency(totals.sparen)} tone="positive" />
      <StatCard
        label={`${saldo >= 0 ? "Overschot" : "Tekort"} / maand`}
        value={formatCurrency(Math.abs(saldo))}
        tone={saldo >= 0 ? "positive" : "negative"}
      />
    </StatGrid>
  );
}
