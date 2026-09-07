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

function CostCard({
  row,
  receiptUrl,
  onEdit,
}: {
  row: BuildCost;
  receiptUrl: string | undefined;
  onEdit: () => void;
}) {
  const betaald = Number(row.paid_amount);
  const totaal = Number(row.amount);
  const openstaand = totaal - betaald;
  const voortgang = totaal > 0 ? Math.min(100, (betaald / totaal) * 100) : 0;

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="text-left font-medium text-foreground hover:text-[var(--huis-accent)] hover:underline"
        >
          {row.description || row.category}
        </button>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
            row.status === "betaald"
              ? "bg-success/10 text-[var(--huis-groen)]"
              : "bg-yellow-500/10 text-yellow-600"
          }`}
        >
          {row.status === "betaald" ? "Betaald" : "Gepland"}
        </span>
      </div>
      <p className="text-xl font-semibold text-[var(--huis-donker)]">{formatCurrency(totaal)}</p>
      {betaald > 0 && (
        <>
          <div className="h-1.5 w-full rounded-full bg-black/10">
            <div className="h-1.5 rounded-full bg-[var(--huis-groen)]" style={{ width: `${voortgang}%` }} />
          </div>
          <p className="text-xs text-muted">
            {formatCurrency(betaald)} betaald
            {openstaand > 0 && <span className="ml-1.5 text-danger">· nog {formatCurrency(openstaand)}</span>}
          </p>
        </>
      )}
      <p className="text-xs text-muted">
        {row.category} · {formatDate(row.date)}
        {receiptUrl && (
          <>
            {" · "}
            <a href={receiptUrl} target="_blank" rel="noreferrer" className="text-[var(--huis-accent)] underline">
              bonnetje
            </a>
          </>
        )}
      </p>
      <div className="mt-1 flex gap-3 border-t border-border pt-2">
        <form action={deleteBuildCost.bind(null, row.id)}>
          <button type="submit" className="text-xs text-muted hover:text-danger">
            Verwijderen
          </button>
        </form>
      </div>
    </div>
  );
}

function CostGroup({
  title,
  hint,
  rows,
  receiptUrls,
  onEdit,
}: {
  title: string;
  hint: string;
  rows: BuildCost[];
  receiptUrls: Record<string, string>;
  onEdit: (id: string) => void;
}) {
  if (rows.length === 0) return null;
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <div>
          <h3 className="text-sm font-medium text-foreground">
            {title} <span className="text-muted">({rows.length})</span>
          </h3>
          <p className="text-xs text-muted">{hint}</p>
        </div>
        <span className="shrink-0 text-sm font-medium text-foreground">{formatCurrency(totaal)}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <CostCard key={r.id} row={r} receiptUrl={receiptUrls[r.id]} onEdit={() => onEdit(r.id)} />
        ))}
      </div>
    </div>
  );
}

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

  const gemaakt = rows.filter((r) => r.status === "betaald");
  const verwacht = rows.filter((r) => r.status !== "betaald");

  return (
    <>
      <div className="flex flex-col gap-8">
        <CostGroup
          title="Gemaakte kosten"
          hint="Al (deels) betaald."
          rows={gemaakt}
          receiptUrls={receiptUrls}
          onEdit={setEditingId}
        />
        <CostGroup
          title="Verwachte kosten"
          hint="Nog niet betaald."
          rows={verwacht}
          receiptUrls={receiptUrls}
          onEdit={setEditingId}
        />
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Kostenpost bewerken">
        {editingRow && <EditCostForm row={editingRow} onSaved={() => setEditingId(null)} />}
      </EditDialog>
    </>
  );
}
