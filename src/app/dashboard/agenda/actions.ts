"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function validDate(value: string) {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function parseEvent(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Geef de afspraak een naam.");
  if (title.length > 120) throw new Error("De naam is te lang (maximaal 120 tekens).");

  const date = String(formData.get("date") ?? "");
  if (!validDate(date)) throw new Error("Kies een geldige datum.");

  const endDateRaw = String(formData.get("end_date") ?? "");
  const endDate = endDateRaw || null;
  if (endDate && (!validDate(endDate) || endDate < date)) throw new Error("De einddatum moet op of na de begindatum liggen.");

  const allDay = formData.get("all_day") === "on";
  const startRaw = String(formData.get("start_time") ?? "");
  const endRaw = String(formData.get("end_time") ?? "");
  if (!allDay) {
    if (!TIME.test(startRaw)) throw new Error("Vul een starttijd in, of kies Hele dag.");
    if (endRaw && (!TIME.test(endRaw) || ((!endDate || endDate === date) && endRaw < startRaw))) {
      throw new Error("De eindtijd moet na de starttijd liggen.");
    }
  }

  const forWhom = String(formData.get("for_whom") ?? "samen");
  if (!["samen", "person1", "person2"].includes(forWhom)) throw new Error("Kies voor wie de afspraak is.");

  const repeat = String(formData.get("repeat") ?? "geen");
  if (!["geen", "wekelijks", "maandelijks", "jaarlijks"].includes(repeat)) throw new Error("Kies een geldige herhaling.");

  const repeatUntilRaw = String(formData.get("repeat_until") ?? "");
  const repeatUntil = repeat === "geen" || !repeatUntilRaw ? null : repeatUntilRaw;
  if (repeatUntil && (!validDate(repeatUntil) || repeatUntil < date)) throw new Error("Herhalen tot moet op of na de begindatum liggen.");

  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;

  return {
    title,
    date,
    end_date: endDate,
    all_day: allDay,
    start_time: allDay ? null : startRaw,
    end_time: allDay || !endRaw ? null : endRaw,
    for_whom: forWhom,
    repeat,
    repeat_until: repeatUntil,
    note,
  };
}

export async function addEvent(formData: FormData) {
  const fields = parseEvent(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").insert(fields);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}

export async function updateEvent(id: string, formData: FormData) {
  const fields = parseEvent(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").update(fields).eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}

export async function deleteEvent(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}
