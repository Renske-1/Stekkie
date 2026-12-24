"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import EditDialog from "@/components/ui/EditDialog";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { DEDUCTIBLE_KINDS, parseDeductible } from "@/lib/deductible";
import type { PostOption } from "@/lib/expenseCategories";
import { deleteUnexpectedCost } from "./actions";
import { EditUnexpectedCostForm, type UnexpectedCost } from "./CostForms";

const dayFormat = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function dayTitle(date: string) {
  const text = dayFormat.format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** De aankopen van een maand, per dag, met een dagtotaal. Tikken op een regel opent hem om te bewerken. */
export default function BoekjeList({
  rows,
  receiptUrls,
  categories,
  posts,
  postNames,
}: {
  rows: UnexpectedCost[];
  receiptUrls: Record<string, string>;
  categories: string[];
  posts: Record<string, PostOption[]>;
  /** id van een post uit Vast budget -> naam, om bij een aankoop te tonen. */
  postNames: Record<string, string>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  if (rows.length === 0) {
    return <EmptyState scene="plant" title="Nog geen uitgaven in deze maand">Voeg hierboven je eerste toe.</EmptyState>;
  }

  const days = new Map<string, UnexpectedCost[]>();
  for (const row of rows) days.set(row.date, [...(days.get(row.date) ?? []), row]);

  return (
    <>
      <div className="flex flex-col gap-4">
        {[...days.entries()].map(([date, list]) => (
          <section key={date} className="overflow-hidden rounded-xl bg-surface shadow-sm">
            <div className="flex items-center justify-between bg-black/[0.03] px-4 py-2 text-xs font-medium text-muted">
              <span>{dayTitle(date)}</span>
              <span className="tabular text-foreground">{formatCurrency(list.reduce((sum, r) => sum + Number(r.amount), 0))}</span>
            </div>
            <ul className="divide-y divide-border">
              {list.map((row) => {
                const url = row.receipt_path ? receiptUrls[row.receipt_path] : undefined;
                const post = row.item_id ? postNames[row.item_id] : undefined;
                return (
                  <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                    <button type="button" onClick={() => setEditingId(row.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate font-medium text-foreground">{row.description || row.category}</span>
                      <span className="block truncate text-xs text-muted">
                        {row.category}
                        {post ? ` · ${post}` : ""}
                        {parseDeductible(row.deductible) ? ` · aftrekbaar: ${DEDUCTIBLE_KINDS[parseDeductible(row.deductible)!].toLowerCase()}` : ""}
                      </span>
                    </button>
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-[var(--huis-accent)] hover:underline">
                        Bonnetje
                      </a>
                    )}
                    <span className="tabular shrink-0 font-semibold text-foreground">{formatCurrency(Number(row.amount))}</span>
                    <ConfirmDeleteButton
                      action={deleteUnexpectedCost.bind(null, row.id)}
                      label="×"
                      ariaLabel="Uitgave verwijderen"
                      confirmText="Verwijderen?"
                      className="-mr-2 shrink-0 px-2 py-1 text-xl leading-none text-muted hover:text-danger"
                      formClassName="basis-full justify-end"
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Uitgave bewerken">
        {editingRow && (
          <>
            <EditUnexpectedCostForm row={editingRow} categories={categories} posts={posts} onSaved={() => setEditingId(null)} />
            <div className="mt-4 border-t border-border pt-3">
              <ConfirmDeleteButton
                action={deleteUnexpectedCost.bind(null, editingRow.id)}
                label="Deze uitgave verwijderen"
                className="text-sm text-danger hover:underline"
                formClassName="flex-wrap"
              />
            </div>
          </>
        )}
      </EditDialog>
    </>
  );
}
