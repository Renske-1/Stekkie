"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { normalizePlate } from "@/lib/vehicles";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function optionalDate(formData: FormData, key: string, label: string) {
  const value = String(formData.get(key) ?? "").trim();
  if (value === "") return null;
  if (!DATE.test(value)) throw new UserError(`De ${label} klopt niet.`);
  return value;
}

function optionalAmount(formData: FormData, key: string, label: string) {
  const raw = String(formData.get(key) ?? "").trim().replace(",", ".");
  if (raw === "") return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value >= 1_000_000) throw new UserError(`Het bedrag bij ${label} klopt niet.`);
  return value;
}

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max) || null;
}

function vehicleFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 80) throw new UserError("Geef de auto een naam, bijvoorbeeld het merk en model.");
  const plate = normalizePlate(String(formData.get("license_plate") ?? ""));
  return {
    name,
    license_plate: plate || null,
    apk_date: optionalDate(formData, "apk_date", "APK-datum"),
    insurer: text(formData, "insurer", 80),
    insurance_renewal: optionalDate(formData, "insurance_renewal", "datum waarop de verzekering verlengt"),
    road_tax: optionalAmount(formData, "road_tax", "wegenbelasting"),
    notes: text(formData, "notes", 500),
  };
}

function refresh() {
  revalidatePath("/dashboard/auto");
  revalidatePath("/dashboard", "layout");
}

export async function addVehicle(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("vehicles").insert(vehicleFields(formData));
  if (error) throw new UserError(friendlyError(error));
  refresh();
}

export async function updateVehicle(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("vehicles").update(vehicleFields(formData)).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  refresh();
}

export async function deleteVehicle(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("vehicles").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  refresh();
}

export async function addMaintenance(vehicleId: string, formData: FormData) {
  const date = String(formData.get("date") ?? "");
  if (!DATE.test(date)) throw new UserError("Vul een datum in.");
  const description = String(formData.get("description") ?? "").trim();
  if (!description || description.length > 200) throw new UserError("Vul in wat er gedaan is.");
  const mileageRaw = String(formData.get("mileage") ?? "").trim();
  const mileage = mileageRaw === "" ? null : Number(mileageRaw);
  if (mileage !== null && (!Number.isInteger(mileage) || mileage < 0 || mileage > 5_000_000)) throw new UserError("De kilometerstand klopt niet.");

  const supabase = await createClient();
  const { error } = await supabase.from("vehicle_maintenance").insert({
    vehicle_id: vehicleId,
    date,
    description,
    mileage,
    amount: optionalAmount(formData, "amount", "onderhoud"),
  });
  if (error) throw new UserError(friendlyError(error));
  refresh();
}

export async function deleteMaintenance(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("vehicle_maintenance").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  refresh();
}
