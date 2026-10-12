import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getReceiptUrl } from "./actions";
import AankopenBoard from "./AankopenBoard";
import AddPurchaseForm from "./AddPurchaseForm";

export const metadata = { title: "Aankopen" };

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
      <PageHeader icon={NAV_ICON_PATHS.aankopen} color="gold" title="Aankopen" subtitle="Inrichting per verdieping en kamer." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Nu</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalNu)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Al betaald</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalBetaald)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Nog te betalen</p>
          <p className="mt-1 text-2xl font-semibold text-danger">
            {formatCurrency(totaalOpenstaand)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Later</p>
          <p className="mt-1 text-2xl font-semibold text-muted">{formatCurrency(totaalLater)}</p>
        </div>
      </div>

      <AddPurchaseForm planningTasks={planningTasks} />

      <AankopenBoard rows={rows} planningTasks={planningTasks} receiptUrls={receiptUrls} />
    </div>
  );
}
