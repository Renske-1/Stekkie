"use client";

import { useState } from "react";
import { formatCurrency, formatDate } from "@/lib/format";
import EditDialog from "@/components/ui/EditDialog";
import { deleteBuildCost } from "./actions";
import { EditCostForm } from "./CostForms";

type BuildCost = {
  id: string;
  date: string;
  category: string;
  description: string | null;
  amount: number;
  paid_amount: number;
  status: string;
  receipt_path: string | null;
};

export default function KostenList({
  rows,
  receiptUrls,
}: {
  rows: BuildCost[];
  receiptUrls: Record<string, string>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  if (rows.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
        Nog geen kosten geregistreerd.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => {
          const betaald = Number(r.paid_amount);
          const totaal = Number(r.amount);
          const openstaand = totaal - betaald;
          const voortgang = totaal > 0 ? Math.min(100, (betaald / totaal) * 100) : 0;

          return (
          <div key={r.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => setEditingId(r.id)}
                className="text-left font-medium text-foreground hover:text-[var(--huis-accent)] hover:underline"
              >
                {r.description || r.category}
              </button>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                  r.status === "betaald"
                    ? "bg-success/10 text-[var(--huis-groen)]"
                    : "bg-yellow-500/10 text-yellow-600"
                }`}
              >
                {r.status === "betaald" ? "Betaald" : "Gepland"}
              </span>
            </div>
            <p className="text-xl font-semibold text-[var(--huis-donker)]">
              {formatCurrency(totaal)}
            </p>
            {betaald > 0 && (
              <>
                <div className="h-1.5 w-full rounded-full bg-black/10">
                  <div
                    className="h-1.5 rounded-full bg-[var(--huis-groen)]"
                    style={{ width: `${voortgang}%` }}
                  />
                </div>
                <p className="text-xs text-muted">
                  {formatCurrency(betaald)} betaald
                  {openstaand > 0 && (
                    <span className="ml-1.5 text-danger">· nog {formatCurrency(openstaand)}</span>
                  )}
                </p>
              </>
            )}
            <p className="text-xs text-muted">
              {r.category} · {formatDate(r.date)}
              {receiptUrls[r.id] && (
                <>
                  {" · "}
                  <a
                    href={receiptUrls[r.id]}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--huis-accent)] underline"
                  >
                    bonnetje
                  </a>
                </>
              )}
            </p>
            <div className="mt-1 flex gap-3 border-t border-border pt-2">
              <form action={deleteBuildCost.bind(null, r.id)}>
                <button type="submit" className="text-xs text-muted hover:text-danger">
                  Verwijderen
                </button>
              </form>
            </div>
          </div>
          );
        })}
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Kostenpost bewerken">
        {editingRow && <EditCostForm row={editingRow} onSaved={() => setEditingId(null)} />}
      </EditDialog>
    </>
  );
}
