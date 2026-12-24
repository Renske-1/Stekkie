"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { randomBytes } from "node:crypto";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { normalizeFeedUrl, parseExternalCalendar } from "@/lib/externalCalendar";
import { fetchFeedText } from "@/lib/feedFetch";
import { addDays, todayISO } from "@/lib/format";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function validDate(value: string) {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function parseEvent(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new UserError("Geef de afspraak een naam.");
  if (title.length > 120) throw new UserError("De naam is te lang (maximaal 120 tekens).");

  const date = String(formData.get("date") ?? "");
  if (!validDate(date)) throw new UserError("Kies een geldige datum.");

  const endDateRaw = String(formData.get("end_date") ?? "");
  const endDate = endDateRaw || null;
  if (endDate && (!validDate(endDate) || endDate < date)) throw new UserError("De einddatum moet op of na de begindatum liggen.");

  const allDay = formData.get("all_day") === "on";
  const startRaw = String(formData.get("start_time") ?? "");
  const endRaw = String(formData.get("end_time") ?? "");
  if (!allDay) {
    if (!TIME.test(startRaw)) throw new UserError("Vul een starttijd in, of kies Hele dag.");
    if (endRaw && (!TIME.test(endRaw) || ((!endDate || endDate === date) && endRaw < startRaw))) {
      throw new UserError("De eindtijd moet na de starttijd liggen.");
    }
  }

  const forWhom = String(formData.get("for_whom") ?? "samen");
  if (!["samen", "person1", "person2"].includes(forWhom)) throw new UserError("Kies voor wie de afspraak is.");

  const repeat = String(formData.get("repeat") ?? "geen");
  if (!["geen", "wekelijks", "maandelijks", "jaarlijks"].includes(repeat)) throw new UserError("Kies een geldige herhaling.");

  const repeatUntilRaw = String(formData.get("repeat_until") ?? "");
  const repeatUntil = repeat === "geen" || !repeatUntilRaw ? null : repeatUntilRaw;
  if (repeatUntil && (!validDate(repeatUntil) || repeatUntil < date)) throw new UserError("Herhalen tot moet op of na de begindatum liggen.");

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
    kids_can_see: formData.get("kids_can_see") === "on",
  };
}

export async function addEvent(formData: FormData) {
  const fields = parseEvent(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").insert(fields);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}

export async function updateEvent(id: string, formData: FormData) {
  const fields = parseEvent(formData);
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").update(fields).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}

export async function deleteEvent(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
}

/** Maakt (of vernieuwt) de geheime agenda-link van het huishouden. Een eerdere link werkt daarna niet meer. */
export async function createAgendaLink() {
  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const token = randomBytes(24).toString("base64url");

  const { error } = await supabase
    .from("household_settings")
    .upsert({ owner_id: ownerId, agenda_token: token, updated_at: new Date().toISOString() });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/beheer/agenda");
  return token;
}

/** Zet de agenda-link uit: de link werkt niet meer. */
export async function removeAgendaLink() {
  const supabase = await createClient();
  const ownerId = await getHouseholdOwnerId(supabase);
  const { error } = await supabase
    .from("household_settings")
    .upsert({ owner_id: ownerId, agenda_token: null, updated_at: new Date().toISOString() });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
  revalidatePath("/dashboard/beheer/agenda");
}

const MAX_FEEDS = 5;

/** Voegt een andere agenda toe (alleen lezen). De link wordt eerst opgehaald en gecontroleerd. */
export async function addFeed(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new UserError("Geef de agenda een naam.");
  if (name.length > 60) throw new UserError("De naam is te lang (maximaal 60 tekens).");

  const checked = normalizeFeedUrl(String(formData.get("url") ?? ""));
  if (!checked.ok) throw new UserError(checked.reason);

  const supabase = await createClient();
  const { count } = await supabase.from("calendar_feeds").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_FEEDS) throw new UserError(`Je kunt maximaal ${MAX_FEEDS} agenda's koppelen.`);

  try {
    const text = await fetchFeedText(checked.url);
    parseExternalCalendar(text, name, todayISO(), addDays(todayISO(), 31));
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    throw new UserError(
      message && !/ICAL|parse|invalid/i.test(message)
        ? message
        : "Deze link kon niet als agenda gelezen worden. Controleer of het de agenda-link (.ics) is.",
    );
  }

  const { error } = await supabase.from("calendar_feeds").insert({ name, url: checked.url });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
  revalidatePath("/dashboard/beheer/agenda");
}

export async function removeFeed(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_feeds").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/agenda");
  revalidatePath("/dashboard/beheer/agenda");
}
