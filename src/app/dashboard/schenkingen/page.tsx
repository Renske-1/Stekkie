import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Waarvan ontvangen</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">
            {formatCurrency(ontvangen)}
          </p>
        </div>
      </div>

      <AddGiftForm />

      <SchenkingenList rows={rows} />
    </div>
  );
}
