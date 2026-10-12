import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import AddGiftForm from "./AddGiftForm";
import SchenkingenList from "./SchenkingenList";

export const metadata = { title: "Schenkingen" };

export default async function SchenkingenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gifts")
    .select("*")
    .order("date", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const ontvangen = rows
    .filter((r) => r.status === "ontvangen")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader icon={NAV_ICON_PATHS.schenkingen} color="teal" title="Gekregen schenkingen" subtitle="Bijdragen van familie voor het huis." />

      <StatGrid columns={2}>
        <StatCard label="Totaal" value={formatCurrency(totaal)} tone="positive" />
        <StatCard label="Waarvan ontvangen" value={formatCurrency(ontvangen)} />
      </StatGrid>

      <AddGiftForm />

      <SchenkingenList rows={rows} />
    </div>
  );
}
