import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { getReceiptUrls } from "./actions";
import { AddUnexpectedCostForm, type UnexpectedCost } from "./CostForms";
import { loadExpenseOptions } from "@/lib/expenseCategories";
import UnexpectedCostList from "./UnexpectedCostList";

export const metadata = { title: "Overige uitgaven" };

export default async function OnvoorzienPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("unexpected_costs").select("*").eq("kind", "overig").order("date", { ascending: false });

  const rows = (data ?? []) as UnexpectedCost[];
  const { categories, posts } = await loadExpenseOptions(supabase);

  const thisMonth = currentMonth();
  const thisYear = thisMonth.slice(0, 4);
  const sum = (items: UnexpectedCost[]) => items.reduce((total, r) => total + Number(r.amount), 0);
  const totaalMaand = sum(rows.filter((r) => r.date.startsWith(thisMonth)));
  const totaalJaar = sum(rows.filter((r) => r.date.startsWith(thisYear)));

  const perCategorie = [...categories, ...rows.map((r) => r.category)]
    .filter((c, i, all) => all.indexOf(c) === i)
    .map((category) => ({
      category,
      total: sum(rows.filter((r) => r.category === category && r.date.startsWith(thisYear))),
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const receiptUrls = await getReceiptUrls(rows.flatMap((r) => (r.receipt_path ? [r.receipt_path] : [])));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.onvoorzien}
        color="plum"
        title="Overige uitgaven"
        subtitle="Eenmalige uitgaven buiten je vaste budget, zoals een reparatie bij de garage. Scan het bonnetje: het wordt gelezen, ingevuld en bewaard als bewijs."
      />

      <StatGrid columns={2}>
        <StatCard label="Deze maand" value={formatCurrency(totaalMaand)} />
        <StatCard
          label="Dit jaar"
          value={formatCurrency(totaalJaar)}
          hint={
            perCategorie.length > 0
              ? perCategorie.map((c) => `${c.category} ${formatCurrency(c.total)}`).join(" · ")
              : undefined
          }
        />
      </StatGrid>

      <AddUnexpectedCostForm categories={categories} posts={posts} />

      <UnexpectedCostList rows={rows} receiptUrls={receiptUrls} categories={categories} posts={posts} />
    </div>
  );
}
