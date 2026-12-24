"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { requireKid } from "@/lib/kidSession";
import { jobAmount, roundMoney } from "@/lib/kids";
import { todayISO } from "@/lib/format";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function validDate(value: string) {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function money(raw: FormDataEntryValue | null, label = "bedrag") {
  const text = String(raw ?? "").replace(",", ".").trim();
  if (text === "") return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0 || value >= 100000) throw new UserError(`Vul een geldig ${label} in.`);
  return roundMoney(value);
}

function text(raw: FormDataEntryValue | null, max: number) {
  return String(raw ?? "").trim().slice(0, max);
}

/** Alle acties van het kind lopen via de eigen inlog: de database (RLS en triggers) bepaalt wat mag. */
async function kidDb() {
  const kid = await requireKid();
  return { kid, supabase: await createClient() };
}

/** Onze eigen meldingen uit de database (P0001, bv. "Zoveel geld heb je niet vrij.") laten we zo zien. */
function dbMessage(error: { code?: string; message: string }) {
  return error.code === "P0001" ? error.message : friendlyError(error);
}

function done() {
  revalidatePath("/kind", "layout");
}

// ---------------------------------------------------------------- geld

/** Een bijbaan of cadeau: wacht tot de ouders het goedkeuren. */
export async function addEarning(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const kind = String(formData.get("kind") ?? "bijbaan");
  if (kind !== "bijbaan" && kind !== "cadeau") throw new UserError("Kies bijbaan of cadeau.");

  const hoursRaw = money(formData.get("hours"), "aantal uren");
  const rate = money(formData.get("rate"), "uurloon");
  const amount = jobAmount({ hours: hoursRaw, rate, amount: money(formData.get("amount")) });
  if (!(amount > 0)) throw new UserError("Vul een bedrag in, of uren en uurloon.");

  const date = String(formData.get("date") ?? todayISO());
  if (!validDate(date)) throw new UserError("Kies een geldige datum.");
  const note = text(formData.get("note"), 120);
  if (!note) throw new UserError("Vertel waarvoor het is.");

  const { error } = await supabase
    .from("kid_transactions")
    .insert({ kid_id: kid.kid_id, date, amount, kind, note, hours: kind === "bijbaan" ? hoursRaw : null });
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function addSpending(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const amount = money(formData.get("amount"));
  if (!amount) throw new UserError("Vul in hoeveel je hebt uitgegeven.");
  const note = text(formData.get("note"), 120);
  if (!note) throw new UserError("Vertel waarvoor je het uitgaf.");
  const date = String(formData.get("date") ?? todayISO());
  if (!validDate(date)) throw new UserError("Kies een geldige datum.");

  const { error } = await supabase.from("kid_transactions").insert({ kid_id: kid.kid_id, date, amount: -amount, kind: "uitgave", note });
  if (error) throw new UserError(dbMessage(error));
  done();
}

/** Trekt een aanvraag in die nog niet is goedgekeurd. */
export async function withdrawRequest(id: string) {
  const { supabase } = await kidDb();
  const { error } = await supabase.from("kid_transactions").delete().eq("id", id).eq("status", "in_afwachting");
  if (error) throw new UserError(friendlyError(error));
  done();
}

// ---------------------------------------------------------------- spaarpotjes

export async function addGoal(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const name = text(formData.get("name"), 60);
  if (!name) throw new UserError("Wat wil je kopen?");
  const target = money(formData.get("target_amount"), "bedrag");
  if (!target) throw new UserError("Hoeveel kost het?");
  const neededByRaw = String(formData.get("needed_by") ?? "");
  if (neededByRaw && !validDate(neededByRaw)) throw new UserError("Kies een geldige datum.");
  const emoji = text(formData.get("emoji"), 8) || "🎯";

  const { error } = await supabase.from("kid_goals").insert({
    kid_id: kid.kid_id,
    name,
    emoji,
    target_amount: target,
    needed_by: neededByRaw || null,
    needs: text(formData.get("needs"), 200) || null,
  });
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function deleteGoal(id: string) {
  const { supabase } = await kidDb();
  const { error } = await supabase.from("kid_goals").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}

/** Geld in een spaarpotje stoppen (positief) of eruit halen (negatief). */
export async function moveMoney(goalId: string, direction: "in" | "uit", formData: FormData) {
  const { kid, supabase } = await kidDb();
  const amount = money(formData.get("amount"));
  if (!amount) throw new UserError("Vul een bedrag in.");

  const { error } = await supabase
    .from("kid_goal_deposits")
    .insert({ kid_id: kid.kid_id, goal_id: goalId, date: todayISO(), amount: direction === "in" ? amount : -amount });
  if (error) throw new UserError(dbMessage(error));
  done();
}

// ---------------------------------------------------------------- abonnementen

export async function addSubscription(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const name = text(formData.get("name"), 60);
  if (!name) throw new UserError("Hoe heet het abonnement?");
  const amount = money(formData.get("amount"));
  if (!amount) throw new UserError("Wat kost het?");
  const period = String(formData.get("period") ?? "maand");
  if (!["week", "maand", "jaar"].includes(period)) throw new UserError("Kies week, maand of jaar.");

  const { error } = await supabase
    .from("kid_subscriptions")
    .insert({ kid_id: kid.kid_id, name, amount, period, emoji: text(formData.get("emoji"), 8) || "📱", note: text(formData.get("note"), 200) || null });
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function deleteSubscription(id: string) {
  const { supabase } = await kidDb();
  const { error } = await supabase.from("kid_subscriptions").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}

// ---------------------------------------------------------------- verjaardagen

export async function addBirthday(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const name = text(formData.get("name"), 60);
  if (!name) throw new UserError("Wie is er jarig?");

  const day = Number(formData.get("birth_day"));
  const month = Number(formData.get("birth_month"));
  if (!Number.isInteger(day) || day < 1 || day > 31 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new UserError("Kies de dag en de maand.");
  }
  if (day > new Date(Date.UTC(2024, month, 0)).getUTCDate()) throw new UserError("Deze dag bestaat niet in die maand.");

  const yearRaw = String(formData.get("birth_year") ?? "").trim();
  const year = yearRaw ? Number(yearRaw) : null;
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2100)) throw new UserError("Vul een geldig geboortejaar in, of laat het leeg.");

  const { error } = await supabase.from("kid_birthdays").insert({
    kid_id: kid.kid_id,
    name,
    birth_day: day,
    birth_month: month,
    birth_year: year,
    gift_idea: text(formData.get("gift_idea"), 200) || null,
    budget: money(formData.get("budget"), "budget"),
  });
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function deleteBirthday(id: string) {
  const { supabase } = await kidDb();
  const { error } = await supabase.from("kid_birthdays").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}

// ---------------------------------------------------------------- agenda

export async function addKidEvent(formData: FormData) {
  const { kid, supabase } = await kidDb();
  const title = text(formData.get("title"), 100);
  if (!title) throw new UserError("Geef de afspraak een naam.");
  const date = String(formData.get("date") ?? "");
  if (!validDate(date)) throw new UserError("Kies een geldige datum.");
  const endRaw = String(formData.get("end_date") ?? "");
  if (endRaw && (!validDate(endRaw) || endRaw < date)) throw new UserError("De einddatum moet op of na de begindatum liggen.");

  const allDay = formData.get("all_day") === "on";
  const start = String(formData.get("start_time") ?? "");
  const end = String(formData.get("end_time") ?? "");
  if (!allDay) {
    if (!TIME.test(start)) throw new UserError("Vul een starttijd in, of kies Hele dag.");
    if (end && (!TIME.test(end) || ((!endRaw || endRaw === date) && end < start))) throw new UserError("De eindtijd moet na de starttijd liggen.");
  }

  const { error } = await supabase.from("kid_events").insert({
    kid_id: kid.kid_id,
    title,
    date,
    end_date: endRaw || null,
    all_day: allDay,
    start_time: allDay ? null : start,
    end_time: allDay || !end ? null : end,
    note: text(formData.get("note"), 300) || null,
    shared: formData.get("shared") === "on",
  });
  if (error) throw new UserError(friendlyError(error));
  done();
}

export async function deleteKidEvent(id: string) {
  const { supabase } = await kidDb();
  const { error } = await supabase.from("kid_events").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  done();
}
