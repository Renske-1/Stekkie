import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { getReceiptUrl } from "./actions";
import AankopenBoard from "./AankopenBoard";
import AddPurchaseForm from "./AddPurchaseForm";

export const metadata = { title: "Inrichting" };

export default async function AankopenPage() {
  const supabase = await createClient();
  const [{ data: purchases }, { data: tasks }] = await Promise.all([
    supabase.from("purchases").select("*").order("created_at", { ascending: true }),
    supabase
      .from("planning_tasks")
      .select("id, name, status")
      .order("start_date", { ascending: true, nullsFirst: false }),
  ]);

  const rows = purchases ?? [];
  const planningTasks = tasks ?? [];

  const receiptUrls: Record<string, string> = {};
  for (const r of rows) {
    if (r.receipt_path) {
      const url = await getReceiptUrl(r.receipt_path);
      if (url) receiptUrls[r.id] = url;
    }
  }

  const totaalNu = rows.reduce((sum, r) => sum + Number(r.amount_now), 0);
  const totaalLater = rows.reduce((sum, r) => sum + Number(r.amount_later), 0);
  const totaalBetaald = rows.reduce((sum, r) => sum + Number(r.paid_amount), 0);
  const totaalOpenstaand = totaalNu - totaalBetaald;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader icon={NAV_ICON_PATHS.aankopen} color="gold" title="Inrichting" subtitle="Wat je koopt voor de inrichting van het huis, per verdieping en kamer." />

      <StatGrid columns={4}>
        <StatCard label="Nu" value={formatCurrency(totaalNu)} />
        <StatCard label="Al betaald" value={formatCurrency(totaalBetaald)} tone="positive" />
        <StatCard label="Nog te betalen" value={formatCurrency(totaalOpenstaand)} tone="negative" />
        <StatCard label="Later" value={formatCurrency(totaalLater)} tone="muted" />
      </StatGrid>

      <AddPurchaseForm planningTasks={planningTasks} />

      <AankopenBoard rows={rows} planningTasks={planningTasks} receiptUrls={receiptUrls} />
    </div>
  );
}
