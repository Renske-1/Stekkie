import { daysBetween } from "./format";

export type Vehicle = {
  id: string;
  name: string;
  license_plate: string | null;
  apk_date: string | null; // YYYY-MM-DD
  insurer: string | null;
  insurance_renewal: string | null; // YYYY-MM-DD
  road_tax: number | null; // per kwartaal
  notes: string | null;
};

export type VehicleMaintenance = {
  id: string;
  vehicle_id: string;
  date: string;
  description: string;
  mileage: number | null;
  amount: number | null;
};

/** Hoeveel dagen van tevoren Stekkie waarschuwt voor de APK en het verlengen van de verzekering. */
export const VEHICLE_REMINDER_DAYS = 30;

/** Een kenteken netjes: hoofdletters, streepjes tussen de groepen blijven staan, spaties eruit. */
export function normalizePlate(input: string) {
  return input.trim().toUpperCase().replace(/\s+/g, "-").replace(/[^A-Z0-9-]/g, "").slice(0, 12);
}

const dagen = (n: number) => `${n} ${n === 1 ? "dag" : "dagen"}`;

/**
 * Herinneringen voor de auto: vanaf 30 dagen voor de APK-datum en de datum waarop de verzekering verlengt.
 * Een verlopen APK blijft nog een maand in beeld.
 */
export function vehicleReminders(list: Vehicle[], today: string): { id: string; message: string; href: string }[] {
  const reminders: { id: string; message: string; href: string }[] = [];
  for (const v of list) {
    if (v.apk_date) {
      const days = daysBetween(today, v.apk_date);
      if (days <= VEHICLE_REMINDER_DAYS && days >= -VEHICLE_REMINDER_DAYS) {
        reminders.push({
          id: `auto-apk-${v.id}-${v.apk_date}`,
          message:
            days < 0
              ? `Auto: de APK van ${v.name} is verlopen`
              : days === 0
                ? `Auto: de APK van ${v.name} verloopt vandaag`
                : `Auto: de APK van ${v.name} verloopt over ${dagen(days)}`,
          href: "/dashboard/auto",
        });
      }
    }
    if (v.insurance_renewal) {
      const days = daysBetween(today, v.insurance_renewal);
      if (days <= VEHICLE_REMINDER_DAYS && days >= 0) {
        const wie = v.insurer ? ` bij ${v.insurer}` : "";
        reminders.push({
          id: `auto-verzekering-${v.id}-${v.insurance_renewal}`,
          message:
            days === 0
              ? `Auto: de verzekering van ${v.name}${wie} verlengt vandaag`
              : `Auto: de verzekering van ${v.name}${wie} verlengt over ${dagen(days)}. Nog vergelijken of opzeggen?`,
          href: "/dashboard/auto",
        });
      }
    }
  }
  return reminders;
}

/** Totaal uitgegeven aan onderhoud en de hoogste bekende kilometerstand, per auto. */
export function maintenanceSummary(entries: VehicleMaintenance[]) {
  const total = entries.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const mileages = entries.map((e) => e.mileage).filter((m): m is number => m !== null);
  return { total, lastMileage: mileages.length > 0 ? Math.max(...mileages) : null };
}
