import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import EnergyView, { type StoredReading } from "./EnergyView";

export const metadata = { title: "Energie" };

export default async function EnergiePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("meter_readings").select("id, date, kind, reading").order("date", { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.energie}
        color="gold"
        title="Energie"
        subtitle="Noteer je meterstanden voor stroom, gas en water. Stekkie laat zien hoeveel je verbruikt en wat dat over een jaar ongeveer wordt, zodat de jaarafrekening je niet verrast."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <EnergyView readings={(data ?? []).map((r) => ({ id: r.id as string, date: r.date as string, kind: r.kind as StoredReading["kind"], reading: Number(r.reading) }))} today={todayISO()} />
      )}
    </div>
  );
}
