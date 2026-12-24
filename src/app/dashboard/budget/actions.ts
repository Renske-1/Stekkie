"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { isItemCategory, moveSection, placeItem, sortItems } from "@/lib/budget";
import { todayISO } from "@/lib/format";

/**
 * Hoe telt een post mee? "verdeeld": omgerekend naar een maandbedrag met de gekozen frequentie.
 * "maanden": het hele bedrag alleen in de aangevinkte maanden (de frequentie is dan niet van belang).
 */
function parseSchedule(formData: FormData): { frequency: string; months: number[] | null; pay_day: number | null } {
  const rawDay = String(formData.get("pay_day") ?? "").trim();
  const day = rawDay === "" ? null : Number(rawDay);
  if (day !== null && (!Number.isInteger(day) || day < 1 || day > 31)) throw new UserError("Kies een dag van de maand tussen 1 en 31.");

  if (String(formData.get("schedule") ?? "verdeeld") !== "maanden") {
    const frequency = String(formData.get("frequency"));
    // Een vaste dag heeft alleen zin als je weet in welke maand: bij een maandelijkse post is dat elke maand.
    return { frequency, months: null, pay_day: frequency === "maand" ? day : null };
  }
  const months = [...new Set(formData.getAll("months").map((m) => Number(m)))].filter((m) => Number.isInteger(m) && m >= 1 && m <= 12).sort((a, b) => a - b);
  if (months.length === 0) throw new UserError("Kies minstens één maand waarin dit bedrag meetelt.");
  return { frequency: "jaar", months, pay_day: day };
}

/** De gekozen categorie, of null voor "zelfde als de subpost". */
function parseCategory(formData: FormData) {
  const value = formData.get("category");
  return isItemCategory(value) ? value : null;
}

export async function addBudgetItem(formData: FormData) {
  const supabase = await createClient();

  const category = parseCategory(formData);
  const { error } = await supabase.from("budget_items").insert({
    ...(category ? { category } : {}),
    section_id: String(formData.get("section_id")),
    name: String(formData.get("name")),
    amount: Number(formData.get("amount")),
    ...parseSchedule(formData),
    is_estimate: formData.has("is_estimate"),
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

export async function updateBudgetItem(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("budget_items")
    .update({
      ...(formData.has("category") ? { category: parseCategory(formData) } : {}),
      section_id: String(formData.get("section_id")),
      name: String(formData.get("name")),
      amount: Number(formData.get("amount")),
      ...parseSchedule(formData),
      is_estimate: formData.has("is_estimate"),
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

/** Zet een schatting om naar een definitief bedrag, zodat hij meetelt in de totalen. */
export async function confirmBudgetItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").update({ is_estimate: false }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

/**
 * Zet een post in een (andere) subpost en categorie, vóór `beforeId` of onderaan. Categorie null is die van de
 * subpost; `beforeId` undefined laat de volgorde zoals hij is. Fouten komen terug als tekst, omdat een
 * gegooide fout in de live versie onleesbaar is.
 */
export async function moveBudgetItem(
  id: string,
  sectionId: string,
  category: string | null,
  beforeId?: string | null,
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const [{ data: item }, { data: target }] = await Promise.all([
    supabase.from("budget_items").select("*").eq("id", id).maybeSingle(),
    supabase.from("budget_sections").select("id, type").eq("id", sectionId).maybeSingle(),
  ]);
  if (!item || !target) return { error: "Deze post of subpost bestaat niet meer. Ververs de pagina." };

  if (category !== null && !isItemCategory(category)) return { error: "Kies een van de vier categorieën." };

  if (item.section_id !== sectionId) {
    const { data: source } = await supabase.from("budget_sections").select("type").eq("id", item.section_id).maybeSingle();
    if (source?.type !== target.type) return { error: "Een post kan niet van uitgaven naar inkomsten of andersom." };
  }
  const changes = {
    ...(item.section_id !== sectionId ? { section_id: sectionId } : {}),
    ...((item.category ?? null) !== category ? { category } : {}),
  };
  if (Object.keys(changes).length > 0) {
    const { error } = await supabase.from("budget_items").update(changes).eq("id", id);
    if (error) return { error: friendlyError(error) };
  }
  if (beforeId === undefined) {
    revalidatePath("/dashboard/budget");
    revalidatePath("/dashboard");
    return {};
  }

  const { data: siblings, error: readError } = await supabase
    .from("budget_items")
    .select("*")
    .eq("section_id", sectionId)
    .order("created_at", { ascending: true });
  let failed = readError;
  if (siblings) {
    const next = placeItem(sortItems(siblings as { id: string; section_id: string; sort_order?: number | null }[]), id, sectionId, beforeId);
    const results = await Promise.all(next.map((row, i) => supabase.from("budget_items").update({ sort_order: i }).eq("id", row.id)));
    failed = results.find((r) => r.error)?.error ?? null;
  }

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
  // Staat de post wel al in de nieuwe subpost, dan is alleen zijn plek daarbinnen niet bewaard: geen foutmelding waard.
  return failed && item.section_id === sectionId ? { error: "De volgorde is niet opgeslagen. Ververs de pagina en probeer het nogmaals." } : {};
}

export async function deleteBudgetItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function addBudgetSection(formData: FormData) {
  const supabase = await createClient();

  const label = String(formData.get("label") ?? "").trim();
  if (!label) throw new UserError("Vul een naam in.");

  const type = String(formData.get("type"));
  // Nieuwe subpost komt onderaan zijn lijst.
  const { data: last } = await supabase
    .from("budget_sections")
    .select("sort_order")
    .eq("type", type)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("budget_sections").insert({
    label,
    type,
    role: String(formData.get("role") ?? "normaal"),
    sort_order: (last?.sort_order ?? -1) + 1,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

/** Schuift een subpost één plek omhoog of omlaag binnen inkomsten of uitgaven. */
export async function moveBudgetSection(id: string, direction: "up" | "down") {
  if (direction !== "up" && direction !== "down") throw new UserError("Ongeldige richting.");
  const supabase = await createClient();

  const { data: current } = await supabase.from("budget_sections").select("type").eq("id", id).maybeSingle();
  if (!current) throw new UserError("Subpost niet gevonden.");

  const { data: siblings, error } = await supabase
    .from("budget_sections")
    .select("id, role")
    .eq("type", current.type)
    .order("sort_order")
    .order("created_at", { ascending: true });
  if (error) throw new UserError(friendlyError(error));

  const next = moveSection((siblings ?? []) as { id: string; role: string }[], id, direction);
  if (!next) return;

  // Alles opnieuw doornummeren, zodat gelijke of ontbrekende nummers nooit voor verwarring zorgen.
  for (let i = 0; i < next.length; i++) {
    const { error: updateError } = await supabase.from("budget_sections").update({ sort_order: i }).eq("id", next[i]);
    if (updateError) throw new UserError(friendlyError(updateError));
  }

  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
}

/** Verandert de soort van een subpost met uitgaven (gewoon, woonlasten of sparen). De database bewaakt welke soorten er bestaan. */
export async function setBudgetSectionRole(id: string, role: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("budget_sections").update({ role }).eq("id", id).eq("type", "uitgaven").select("id");
  if (error) return { error: friendlyError(error) };
  if (!data?.length) return { error: "Deze subpost bestaat niet meer. Ververs de pagina." };
  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard");
  return {};
}

export async function deleteBudgetSection(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("budget_sections").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}

export async function updateHouseholdSplit(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("household_split").upsert({
    person1_name: String(formData.get("person1_name") ?? "").trim() || "Persoon 1",
    person1_income: Number(formData.get("person1_income") ?? 0),
    person2_name: String(formData.get("person2_name") ?? "").trim() || "Persoon 2",
    person2_income: Number(formData.get("person2_income") ?? 0),
    method: String(formData.get("method") ?? "inkomen"),
    updated_at: new Date().toISOString(),
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

export async function addSharedExpense(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("shared_expenses").insert({
    date: String(formData.get("date") ?? "") || todayISO(),
    description: String(formData.get("description")),
    amount: Number(formData.get("amount")),
    paid_by: String(formData.get("paid_by")),
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

/** Legt een terugbetaling tussen de twee personen vast, zodat het saldo weer op nul komt. */
export async function settleSharedExpenses(payer: "person1" | "person2", amount: number) {
  if (payer !== "person1" && payer !== "person2") throw new UserError("Ongeldige persoon.");
  if (!Number.isFinite(amount) || amount <= 0) throw new UserError("Er is niets om af te rekenen.");

  const supabase = await createClient();
  const { error } = await supabase.from("shared_expenses").insert({
    date: todayISO(),
    description: "Terugbetaling",
    amount: Math.round(amount * 100) / 100,
    paid_by: payer,
    kind: "verrekening",
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/budget");
}

export async function deleteSharedExpense(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shared_expenses").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/budget");
}
