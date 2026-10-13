"use client";

import { useState } from "react";
import { formatCurrency, formatDate } from "@/lib/format";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { deleteUnexpectedCost } from "./actions";
import type { PostOption } from "@/lib/expenseCategories";
import { EditUnexpectedCostForm, type UnexpectedCost } from "./CostForms";

const IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;

export default function UnexpectedCostList({
  rows,
  receiptUrls,
  categories,
  posts,
}: {
  rows: UnexpectedCost[];
  receiptUrls: Record<string, string>;
  categories: string[];
  posts: Record<string, PostOption[]>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  if (rows.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
        Nog geen overige uitgaven geregistreerd.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => {
          const url = row.receipt_path ? receiptUrls[row.receipt_path] : undefined;
          const isImage = row.receipt_path ? IMAGE_EXT.test(row.receipt_path) : false;
          return (
            <div key={row.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-sm">
              <button
                type="button"
                onClick={() => setEditingId(row.id)}
                className="text-left font-medium text-foreground hover:text-[var(--huis-accent)] hover:underline"
              >
                {row.description || row.category}
              </button>
              <p className="text-xl font-semibold text-[var(--huis-donker)]">{formatCurrency(Number(row.amount))}</p>
              <p className="text-xs text-muted">
                {row.category} · {formatDate(row.date)}
              </p>
              {url && (
                <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs">
                  {isImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt="Bewijs" className="h-12 w-12 rounded object-cover" />
                  )}
                  <span className="text-[var(--huis-accent)] underline">Bewijs bekijken</span>
                </a>
              )}
              {row.receipt_path && !url && <p className="text-xs text-muted">Bewijs toegevoegd</p>}
              <div className="mt-1 flex gap-3 border-t border-border pt-2">
                <ConfirmDeleteButton action={deleteUnexpectedCost.bind(null, row.id)} />
              </div>
            </div>
          );
        })}
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Uitgave bewerken">
        {editingRow && <EditUnexpectedCostForm row={editingRow} categories={categories} posts={posts} onSaved={() => setEditingId(null)} />}
      </EditDialog>
    </>
  );
}
