"use server";

import { UserError } from "@/lib/userError";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { matchRule, rulePattern, type BankRule } from "@/lib/bankRules";
import type { ImportRow } from "@/lib/bankCsv";

const MAX_ROWS_PER_CALL = 1000;

function isValidRow(row: ImportRow) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    Number.isFinite(row.amount) &&
    Math.abs(row.amount) < 1e9 &&
    typeof row.counterparty === "string" &&
    typeof row.description === "string" &&
    Number.isInteger(row.occurrence) &&
    row.occurrence >= 1
  );
}

/** Voegt ingelezen regels toe. Regels die er al zijn (eerdere import) worden overgeslagen. */
export async function importTransactions(rows: ImportRow[]) {
  if (!Array.isArray(rows) || rows.length === 0) throw new UserError("Geen regels om te importeren.");
  if (rows.length > MAX_ROWS_PER_CALL) throw new UserError("Te veel regels in één keer.");
  if (!rows.every(isValidRow)) throw new UserError("Het bestand bevat regels die niet kloppen.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { data: rules } = await supabase.from("bank_rules").select("pattern, status, section_id, item_id");

  const records = rows.map((row) => {
    const base = [row.date, row.amount.toFixed(2), row.counterparty, row.description].join("|");
    const rule = matchRule(row, (rules ?? []) as BankRule[]);
    return {
      date: row.date,
      amount: row.amount,
      counterparty: row.counterparty.slice(0, 200) || null,
      description: row.description.slice(0, 500) || null,
      hash: createHash("sha256").update(`${base}#${row.occurrence}`).digest("hex"),
      status: rule ? rule.status : "nieuw",
      section_id: rule?.section_id ?? null,
      item_id: rule?.item_id ?? null,
    };
  });

  const { data, error } = await supabase
    .from("bank_transactions")
    .upsert(records, { onConflict: "user_id,hash", ignoreDuplicates: true })
    .select("id");
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/bank");
  const inserted = data?.length ?? 0;
  return { inserted, duplicates: records.length - inserted };
}

/**
 * Maakt van een terugkerende betaling een post in Vast budget (maandelijks, met de vaste dag) en koppelt de regels
 * ervan eraan. Ook wordt er een regel onthouden, zodat nieuwe regels van dezelfde tegenpartij vanzelf meekomen.
 */
export async function addRecurringToBudget(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const payDay = Number(formData.get("pay_day"));
  const sectionId = String(formData.get("section_id") ?? "");
  const direction = String(formData.get("direction") ?? "");
  const txIds = String(formData.get("tx_ids") ?? "").split(",").filter(Boolean);

  if (!name || name.length > 120) throw new UserError("Geef de post een naam.");
  if (!(amount > 0) || amount > 1_000_000) throw new UserError("Het bedrag klopt niet.");
  if (!Number.isInteger(payDay) || payDay < 1 || payDay > 31) throw new UserError("De dag van de maand klopt niet.");
  if (!/^[0-9a-f-]{36}$/.test(sectionId)) throw new UserError("Kies een subpost.");
  if (direction !== "uitgave" && direction !== "inkomst") throw new UserError("Onbekende soort.");
  if (txIds.length === 0 || txIds.length > 500 || txIds.some((id) => !/^[0-9a-f-]{36}$/.test(id))) throw new UserError("Onbekende regels.");

  const supabase = await createClient();
  const { data: section } = await supabase.from("budget_sections").select("id, type").eq("id", sectionId).maybeSingle();
  if (!section) throw new UserError("Subpost niet gevonden.");
  if (section.type !== (direction === "inkomst" ? "inkomsten" : "uitgaven")) {
    throw new UserError(direction === "inkomst" ? "Kies een subpost bij Inkomsten." : "Kies een subpost bij Uitgaven.");
  }

  const { data: item, error } = await supabase
    .from("budget_items")
    .insert({ section_id: sectionId, name, amount, frequency: "maand", months: null, pay_day: payDay, is_estimate: false })
    .select("id")
    .single();
  if (error || !item) throw new UserError(friendlyError(error ?? { message: "Opslaan mislukt." }));

  const target = { status: "vast" as const, section_id: sectionId, item_id: item.id as string };
  for (let i = 0; i < txIds.length; i += 200) {
    const { error: linkError } = await supabase.from("bank_transactions").update(target).in("id", txIds.slice(i, i + 200));
    if (linkError) throw new UserError(friendlyError(linkError));
  }

  const { data: first } = await supabase.from("bank_transactions").select("counterparty, description").eq("id", txIds[0]).maybeSingle();
  const pattern = first ? rulePattern(first.counterparty ?? "", first.description ?? "") : null;
  if (pattern) {
    await supabase.from("bank_rules").upsert({ pattern, status: "vast", section_id: sectionId, item_id: item.id as string }, { onConflict: "user_id,pattern" });
  }

  revalidatePath("/dashboard/bank");
  revalidatePath("/dashboard/budget");
  revalidatePath("/dashboard/huishoudboekje");
  revalidatePath("/dashboard");
}

type Target = { status: "nieuw" | "vast" | "onvoorzien" | "genegeerd"; section_id: string | null; item_id: string | null };

function parseTarget(value: string): Target {
  if (value === "nieuw" || value === "onvoorzien" || value === "genegeerd") return { status: value, section_id: null, item_id: null };
  const match = value.match(/^section:([0-9a-f-]{36})$/);
  if (match) return { status: "vast", section_id: match[1], item_id: null };
  throw new UserError("Onbekende indeling.");
}

/** Deelt een transactie in. Met `alsoSimilar` onthoudt Stekkie de tegenpartij en deelt gelijke nieuwe regels ook in. */
export async function categorizeTransaction(id: string, value: string, alsoSimilar: boolean) {
  const target = parseTarget(value);
  const supabase = await createClient();

  const { data: row, error: findError } = await supabase
    .from("bank_transactions")
    .select("counterparty, description")
    .eq("id", id)
    .maybeSingle();
  if (findError || !row) throw new UserError("Transactie niet gevonden.");

  const { error } = await supabase.from("bank_transactions").update(target).eq("id", id);
  if (error) throw new UserError(friendlyError(error));

  let others = 0;
  if (alsoSimilar && target.status !== "nieuw") {
    const pattern = rulePattern(row.counterparty ?? "", row.description ?? "");
    if (pattern) {
      const rule = { pattern, status: target.status, section_id: target.section_id, item_id: target.item_id };
      const { error: ruleError } = await supabase.from("bank_rules").upsert(rule, { onConflict: "user_id,pattern" });
      if (ruleError) throw new UserError(friendlyError(ruleError));

      const { data: open } = await supabase
        .from("bank_transactions")
        .select("id, counterparty, description")
        .eq("status", "nieuw")
        .neq("id", id)
        .limit(2000);
      const ids = (open ?? [])
        .filter((t) => matchRule({ counterparty: t.counterparty ?? "", description: t.description ?? "" }, [rule]))
        .map((t) => t.id as string);
      for (let i = 0; i < ids.length; i += 200) {
        const { error: bulkError } = await supabase
          .from("bank_transactions")
          .update(target)
          .in("id", ids.slice(i, i + 200));
        if (bulkError) throw new UserError(friendlyError(bulkError));
      }
      others = ids.length;
    }
  }

  revalidatePath("/dashboard/bank");
  return { others };
}

export async function deleteTransaction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("bank_transactions").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/bank");
}

/** Koppelt een ingedeelde uitgave aan een post uit Vast budget (binnen dezelfde subpost), of haalt die koppeling weg. */
export async function setTransactionItem(id: string, itemId: string | null, alsoSimilar: boolean) {
  if (itemId !== null && !/^[0-9a-f-]{36}$/.test(itemId)) throw new UserError("Onbekende post.");
  const supabase = await createClient();

  const { data: row, error: findError } = await supabase
    .from("bank_transactions")
    .select("counterparty, description, status, section_id")
    .eq("id", id)
    .maybeSingle();
  if (findError || !row || row.status !== "vast" || !row.section_id) throw new UserError("Deel de regel eerst in bij een subpost.");

  if (itemId) {
    const { data: item } = await supabase.from("budget_items").select("section_id").eq("id", itemId).maybeSingle();
    if (!item || item.section_id !== row.section_id) throw new UserError("Deze post hoort niet bij die subpost.");
  }

  const { error } = await supabase.from("bank_transactions").update({ item_id: itemId }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));

  let others = 0;
  if (alsoSimilar) {
    const pattern = rulePattern(row.counterparty ?? "", row.description ?? "");
    if (pattern) {
      const rule = { pattern, status: "vast" as const, section_id: row.section_id as string, item_id: itemId };
      const { error: ruleError } = await supabase.from("bank_rules").upsert(rule, { onConflict: "user_id,pattern" });
      if (ruleError) throw new UserError(friendlyError(ruleError));

      const { data: same } = await supabase
        .from("bank_transactions")
        .select("id, counterparty, description")
        .eq("status", "vast")
        .eq("section_id", row.section_id)
        .is("item_id", null)
        .neq("id", id)
        .limit(2000);
      const ids = (same ?? [])
        .filter((t) => matchRule({ counterparty: t.counterparty ?? "", description: t.description ?? "" }, [rule]))
        .map((t) => t.id as string);
      for (let i = 0; i < ids.length; i += 200) {
        const { error: bulkError } = await supabase.from("bank_transactions").update({ item_id: itemId }).in("id", ids.slice(i, i + 200));
        if (bulkError) throw new UserError(friendlyError(bulkError));
      }
      others = itemId ? ids.length : 0;
    }
  }

  revalidatePath("/dashboard/bank");
  return { others };
}
