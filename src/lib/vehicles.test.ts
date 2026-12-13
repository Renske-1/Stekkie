import { describe, expect, it } from "vitest";
import { maintenanceSummary, normalizePlate, vehicleReminders, type Vehicle } from "./vehicles";

const car = (over: Partial<Vehicle> = {}): Vehicle => ({
  id: "c1",
  name: "Golf",
  license_plate: null,
  apk_date: null,
  insurer: null,
  insurance_renewal: null,
  road_tax: null,
  notes: null,
  ...over,
});

describe("herinneringen voor de auto", () => {
  it("waarschuwt 30 dagen voor de APK", () => {
    expect(vehicleReminders([car({ apk_date: "2027-01-12" })], "2026-12-13")).toEqual([
      { id: "auto-apk-c1-2027-01-12", message: "Auto: de APK van Golf verloopt over 30 dagen", href: "/dashboard/auto" },
    ]);
  });

  it("zwijgt als de APK nog ver weg is", () => {
    expect(vehicleReminders([car({ apk_date: "2027-01-13" })], "2026-12-13")).toEqual([]);
  });

  it("meldt een verlopen APK", () => {
    expect(vehicleReminders([car({ apk_date: "2026-12-01" })], "2026-12-13")[0].message).toBe("Auto: de APK van Golf is verlopen");
  });

  it("waarschuwt voor het verlengen van de verzekering, met de verzekeraar", () => {
    const [r] = vehicleReminders([car({ insurance_renewal: "2026-12-14", insurer: "Centraal Beheer" })], "2026-12-13");
    expect(r.id).toBe("auto-verzekering-c1-2026-12-14");
    expect(r.message).toMatch(/^Auto: de verzekering van Golf bij Centraal Beheer verlengt over 1 dag/);
  });

  it("vergeet een verlengde verzekering die al voorbij is", () => {
    expect(vehicleReminders([car({ insurance_renewal: "2026-12-01" })], "2026-12-13")).toEqual([]);
  });
});

describe("kenteken en onderhoud", () => {
  it("schrijft een kenteken in hoofdletters", () => {
    expect(normalizePlate(" ab-123-c ")).toBe("AB-123-C");
    expect(normalizePlate("ab 12 cd")).toBe("AB-12-CD");
  });

  it("telt de kosten op en geeft de hoogste kilometerstand", () => {
    expect(
      maintenanceSummary([
        { id: "1", vehicle_id: "c1", date: "2026-01-01", description: "Grote beurt", mileage: 80000, amount: 450 },
        { id: "2", vehicle_id: "c1", date: "2026-06-01", description: "Banden", mileage: null, amount: 300 },
      ]),
    ).toEqual({ total: 750, lastMileage: 80000 });
  });
});
