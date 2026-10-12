import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getReceiptUrls } from "./actions";
import { AddUnexpectedCostForm, type UnexpectedCost } from "./CostForms";
import { CATEGORIEEN } from "./categories";
import UnexpectedCostList from "./UnexpectedCostList";

export const metadata = { title: "Onvoorziene kosten" };

export default async function OnvoorzienPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("unexpected_costs").select("*").order("date", { ascending: false });

  const rows = (data ?? []) as UnexpectedCost[];

  const thisMonth = currentMonth();
  const thisYear = thisMonth.slice(0, 4);
  const sum = (items: UnexpectedCost[]) => items.reduce((total, r) => total + Number(r.amount), 0);
  const totaalMaand = sum(rows.filter((r) => r.date.startsWith(thisMonth)));
  const totaalJaar = sum(rows.filter((r) => r.date.startsWith(thisYear)));

  const perCategorie = [...CATEGORIEEN, ...rows.map((r) => r.category)]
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
        title="Onvoorziene kosten"
        subtitle="Uitgaven buiten je vaste budget, zoals een reparatie bij de garage — scan het bonnetje er direct bij als bewijs."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Deze maand</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">{formatCurrency(totaalMaand)}</p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Dit jaar</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">{formatCurrency(totaalJaar)}</p>
          {perCategorie.length > 0 && (
            <p className="mt-1 text-xs text-muted">
              {perCategorie.map((c) => `${c.category} ${formatCurrency(c.total)}`).join(" · ")}
            </p>
          )}
        </div>
      </div>

      <AddUnexpectedCostForm />

      <UnexpectedCostList rows={rows} receiptUrls={receiptUrls} />
    </div>
  );
}
