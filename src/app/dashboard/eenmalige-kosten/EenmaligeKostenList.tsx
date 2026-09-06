"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteOneTimeCost, updateOneTimeCost } from "./actions";

type OneTimeCost = {
  id: string;
  description: string;
  amount: number;
  status: string;
  paid_by: string | null;
};

export default function EenmaligeKostenList({ rows }: { rows: OneTimeCost[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateOneTimeCost(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface shadow-sm">
      <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="px-5 py-3 font-medium">Omschrijving</th>
            <th className="px-5 py-3 text-right font-medium">Bedrag</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Betaald door</th>
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="px-5 py-6 text-center text-muted">
                Nog geen eenmalige kosten geregistreerd.
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0">
              <td className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditingId(r.id);
                  }}
                  className="text-foreground hover:text-[var(--huis-accent)] hover:underline"
                >
                  {r.description}
                </button>
              </td>
              <td className="px-5 py-3 text-right">{formatCurrency(Number(r.amount))}</td>
              <td className="px-5 py-3">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    r.status === "betaald"
                      ? "bg-success/10 text-[var(--huis-groen)]"
                      : "bg-yellow-500/10 text-yellow-600"
                  }`}
                >
                  {r.status === "betaald" ? "Betaald" : "Open"}
                </span>
              </td>
              <td className="px-5 py-3 text-muted">{r.paid_by}</td>
              <td className="px-5 py-3 text-right whitespace-nowrap">
                <form action={deleteOneTimeCost.bind(null, r.id)} className="inline">
                  <button type="submit" className="text-xs text-muted hover:text-danger">
                    Verwijderen
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Kostenpost bewerken">
        {editingRow && (
          <form
            onSubmit={(e) => handleEditSubmit(editingRow.id, e)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Input label="Omschrijving" name="description" defaultValue={editingRow.description} required />
            <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={editingRow.amount} required />
            <Select label="Status" name="status" defaultValue={editingRow.status} required>
              <option value="open">Open</option>
              <option value="betaald">Betaald</option>
            </Select>
            <Input label="Betaald door" name="paid_by" defaultValue={editingRow.paid_by ?? ""} />
            {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </div>
  );
}
