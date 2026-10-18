import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { getReceiptUrl } from "./actions";
import { AddCostForm } from "./CostForms";
import KostenList from "./KostenList";
import BouwdepotCard from "./BouwdepotCard";

export const metadata = { title: "Bouwkosten" };

export default async function KostenPage() {
  const supabase = await createClient();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase.from("build_costs").select("*").order("date", { ascending: false }),
    supabase.from("household_settings").select("bouwdepot_totaal").maybeSingle(),
  ]);

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const betaald = rows.reduce((sum, r) => sum + Number(r.paid_amount), 0);
  const voortgang = totaal > 0 ? Math.min(100, (betaald / totaal) * 100) : 0;

  const receiptUrls: Record<string, string> = {};
  for (const r of rows) {
    if (r.receipt_path) {
      const url = await getReceiptUrl(r.receipt_path);
      if (url) receiptUrls[r.id] = url;
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.kosten}
        color="gold"
        title="Bouwkosten"
        subtitle="Alle kosten rond de bouw en verbouwing van het huis, onderverdeeld in verwacht en gemaakt."
      />

      <StatGrid columns={2}>
        <StatCard label="Totaal (gepland + betaald)" value={formatCurrency(totaal)} />
        <StatCard label="Waarvan al betaald" value={formatCurrency(betaald)} tone="positive" />
      </StatGrid>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Voortgang</span>
          <span className="font-medium text-foreground">
            {formatCurrency(betaald)} van {formatCurrency(totaal)}
          </span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-black/10">
          <div
            className="h-2 rounded-full bg-[var(--huis-groen)] transition-all"
            style={{ width: `${voortgang}%` }}
          />
        </div>
      </div>

      <BouwdepotCard bouwdepotTotaal={settings?.bouwdepot_totaal ?? null} betaald={betaald} />

      <AddCostForm />

      <KostenList rows={rows} receiptUrls={receiptUrls} />
    </div>
  );
}
