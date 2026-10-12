"use server";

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
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("Geen regels om te importeren.");
  if (rows.length > MAX_ROWS_PER_CALL) throw new Error("Te veel regels in één keer.");
  if (!rows.every(isValidRow)) throw new Error("Het bestand bevat regels die niet kloppen.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { data: rules } = await supabase.from("bank_rules").select("pattern, status, section_id");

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
    };
  });

  const { data, error } = await supabase
    .from("bank_transactions")
    .upsert(records, { onConflict: "user_id,hash", ignoreDuplicates: true })
    .select("id");
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/bank");
  const inserted = data?.length ?? 0;
  return { inserted, duplicates: records.length - inserted };
}

type Target = { status: "nieuw" | "vast" | "onvoorzien" | "genegeerd"; section_id: string | null };

function parseTarget(value: string): Target {
  if (value === "nieuw" || value === "onvoorzien" || value === "genegeerd") return { status: value, section_id: null };
  const match = value.match(/^section:([0-9a-f-]{36})$/);
  if (match) return { status: "vast", section_id: match[1] };
  throw new Error("Onbekende indeling.");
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
  if (findError || !row) throw new Error("Transactie niet gevonden.");

  const { error } = await supabase.from("bank_transactions").update(target).eq("id", id);
  if (error) throw new Error(friendlyError(error));

  let others = 0;
  if (alsoSimilar && target.status !== "nieuw") {
    const pattern = rulePattern(row.counterparty ?? "", row.description ?? "");
    if (pattern) {
      const rule = { pattern, status: target.status, section_id: target.section_id };
      const { error: ruleError } = await supabase.from("bank_rules").upsert(rule, { onConflict: "user_id,pattern" });
      if (ruleError) throw new Error(friendlyError(ruleError));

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
        if (bulkError) throw new Error(friendlyError(bulkError));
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
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/bank");
}
