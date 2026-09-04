import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { getReceiptUrl } from "./actions";
import { AddCostForm } from "./CostForms";
import KostenList from "./KostenList";

export default async function KostenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("build_costs")
    .select("*")
    .order("date", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const betaald = rows
    .filter((r) => r.status === "betaald")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const receiptUrls: Record<string, string> = {};
  for (const r of rows) {
    if (r.receipt_path) {
      const url = await getReceiptUrl(r.receipt_path);
      if (url) receiptUrls[r.id] = url;
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Gemaakte kosten</h1>
        <p className="text-sm text-muted">Alle kosten rond de bouw en verbouwing van het huis.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal (gepland + betaald)</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Waarvan al betaald</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(betaald)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe kostenpost</h2>
        <AddCostForm />
      </div>

      <KostenList rows={rows} receiptUrls={receiptUrls} />
    </div>
  );
}
