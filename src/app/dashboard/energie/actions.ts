"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { METER_KINDS, checkReading, type MeterKind } from "@/lib/energy";

export async function addReading(formData: FormData) {
  const kind = String(formData.get("kind") ?? "");
  if (!Object.hasOwn(METER_KINDS, kind)) throw new UserError("Kies stroom, gas of water.");
  const date = String(formData.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new UserError("De datum klopt niet.");
  const reading = Number(String(formData.get("reading") ?? "").replace(",", "."));
  if (!Number.isFinite(reading) || reading < 0 || reading >= 100_000_000) throw new UserError("Vul de meterstand in als getal.");

  const supabase = await createClient();
  const { data: existing } = await supabase.from("meter_readings").select("date, reading").eq("kind", kind as MeterKind);
  const problem = checkReading(reading, date, (existing ?? []).map((r) => ({ date: r.date as string, reading: Number(r.reading) })));
  if (problem) throw new UserError(problem);

  const { error } = await supabase.from("meter_readings").insert({ kind, date, reading });
  if (error) {
    if (error.code === "23505") throw new UserError("Er staat voor deze datum al een stand. Verwijder die eerst als je hem wilt vervangen.");
    throw new UserError(friendlyError(error));
  }
  revalidatePath("/dashboard/energie");
}

export async function deleteReading(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("meter_readings").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/energie");
}
