import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddOneTimeCostForm from "./AddOneTimeCostForm";
import EenmaligeKostenList from "./EenmaligeKostenList";

export default async function EenmaligeKostenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("one_time_costs")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const openstaand = rows
    .filter((r) => r.status === "open")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.eenmaligeKosten}
        color="plum"
        title="Eenmalige kosten"
        subtitle="Notaris, NHG en andere eenmalige kosten rond de aankoop van het huis."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Nog open</p>
          <p className="mt-1 text-2xl font-semibold text-yellow-600">{formatCurrency(openstaand)}</p>
        </div>
      </div>

      <AddOneTimeCostForm />

      <EenmaligeKostenList rows={rows} />
    </div>
  );
}
