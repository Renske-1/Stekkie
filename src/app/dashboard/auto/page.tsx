import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import type { Vehicle, VehicleMaintenance } from "@/lib/vehicles";
import PageHeader from "@/components/PageHeader";
import VehicleList from "./VehicleList";

export const metadata = { title: "Auto" };

const num = (value: unknown) => (value === null || value === undefined ? null : Number(value));

export default async function AutoPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: maintenanceRows }] = await Promise.all([
    supabase.from("vehicles").select("*").order("created_at"),
    supabase.from("vehicle_maintenance").select("*").order("date", { ascending: false }).limit(2000),
  ]);

  const vehicles: Vehicle[] = (data ?? []).map((v) => ({
    id: v.id as string,
    name: v.name as string,
    license_plate: (v.license_plate as string | null) ?? null,
    apk_date: (v.apk_date as string | null) ?? null,
    insurer: (v.insurer as string | null) ?? null,
    insurance_renewal: (v.insurance_renewal as string | null) ?? null,
    road_tax: num(v.road_tax),
    notes: (v.notes as string | null) ?? null,
  }));
  const maintenance: VehicleMaintenance[] = (maintenanceRows ?? []).map((m) => ({
    id: m.id as string,
    vehicle_id: m.vehicle_id as string,
    date: m.date as string,
    description: m.description as string,
    mileage: num(m.mileage),
    amount: num(m.amount),
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.auto}
        color="blue"
        title="Auto"
        subtitle="Kenteken, APK, verzekering en onderhoud van je auto op één plek. Stekkie waarschuwt je een maand voor de APK en voor het verlengen van je verzekering."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <VehicleList vehicles={vehicles} maintenance={maintenance} today={todayISO()} />
      )}
    </div>
  );
}
