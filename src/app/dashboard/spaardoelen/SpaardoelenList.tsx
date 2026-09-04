"use client";

import { useState } from "react";
import { formatCurrency, monthYearShort } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteSavingsGoal, updateSavingsGoal } from "./actions";

type ComputedRow = {
  id: string;
  month: string;
  start_balance: number | null;
  monthly_goal: number;
  end_balance: number | null;
  begin: number;
  gespaard: number | null;
  behaald: boolean | null;
  verwacht: number;
};

export default function SpaardoelenList({ rows }: { rows: ComputedRow[] }) {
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
      await updateSavingsGoal(id, formData);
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
            <th className="px-5 py-3 font-medium">Maand</th>
            <th className="px-5 py-3 text-right font-medium">Begin</th>
            <th className="px-5 py-3 text-right font-medium">Doel</th>
            <th className="px-5 py-3 text-right font-medium">Eind</th>
            <th className="px-5 py-3 text-right font-medium">Gespaard</th>
            <th className="px-5 py-3 font-medium">Behaald</th>
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-5 py-6 text-center text-muted">
                Nog geen maanden toegevoegd.
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border last:border-0">
              <td className="px-5 py-2.5 whitespace-nowrap capitalize">
                {monthYearShort(row.month)}
              </td>
              <td className="px-5 py-2.5 text-right text-muted">{formatCurrency(row.begin)}</td>
              <td className="px-5 py-2.5 text-right text-muted">
                {formatCurrency(Number(row.monthly_goal))}
              </td>
              <td className="px-5 py-2.5 text-right">
                {row.end_balance != null ? formatCurrency(Number(row.end_balance)) : (
                  <span className="text-muted">nog niet bekend</span>
                )}
              </td>
              <td
                className={`px-5 py-2.5 text-right ${
                  row.gespaard == null ? "text-muted" : row.gespaard >= 0 ? "text-[var(--huis-groen)]" : "text-danger"
                }`}
              >
                {row.gespaard != null ? formatCurrency(row.gespaard) : "–"}
              </td>
              <td className="px-5 py-2.5">
                {row.behaald == null ? (
                  <span className="text-muted">–</span>
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      row.behaald ? "bg-success/10 text-[var(--huis-groen)]" : "bg-danger/10 text-danger"
                    }`}
                  >
                    {row.behaald ? "Ja" : "Nee"}
                  </span>
                )}
              </td>
              <td className="px-5 py-2.5 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditingId(row.id);
                  }}
                  className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                >
                  Bewerken
                </button>
                <form action={deleteSavingsGoal.bind(null, row.id)} className="inline">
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

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Maand bewerken">
        {editingRow && (
          <form
            onSubmit={(e) => handleEditSubmit(editingRow.id, e)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Input label="Maand" type="month" name="month" defaultValue={editingRow.month.slice(0, 7)} required />
            <Input
              label="Doel per maand (€)"
              type="number"
              name="monthly_goal"
              step="0.01"
              min="0"
              defaultValue={editingRow.monthly_goal}
              required
            />
            <Input
              label="Beginsaldo (1e maand)"
              type="number"
              name="start_balance"
              step="0.01"
              defaultValue={editingRow.start_balance ?? ""}
            />
            <Input
              label="Eindsaldo"
              type="number"
              name="end_balance"
              step="0.01"
              defaultValue={editingRow.end_balance ?? ""}
              placeholder="nog niet bekend"
            />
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
