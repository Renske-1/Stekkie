"use client";

import { useState } from "react";
import { formatCurrency, formatDate, monthLabel } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteIncome, updateIncome } from "./actions";

type Income = {
  id: string;
  week_start: string;
  amount: number;
  hours: number | null;
  note: string | null;
};

export default function ExtraInkomstenList({ rows }: { rows: Income[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  const byMonth = new Map<string, Income[]>();
  for (const r of rows) {
    const key = r.week_start.slice(0, 7);
    const list = byMonth.get(key) ?? [];
    list.push(r);
    byMonth.set(key, list);
  }
  const groups = [...byMonth.entries()].sort(([a], [b]) => b.localeCompare(a));

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateIncome(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  if (groups.length === 0) {
    return <p className="text-sm text-muted">Nog geen inkomsten ingevuld.</p>;
  }

  return (
    <>
      {groups.map(([month, items]) => {
        const subtotaal = items.reduce((sum, r) => sum + Number(r.amount), 0);
        return (
          <div key={month} className="rounded-xl bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h3 className="text-sm font-medium text-foreground capitalize">{monthLabel(month)}</h3>
              <span className="text-sm font-medium text-[var(--huis-groen)]">{formatCurrency(subtotaal)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-0">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setEditingId(r.id);
                          }}
                          className="text-foreground hover:text-[var(--huis-accent)] hover:underline"
                        >
                          {formatDate(r.week_start)}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right font-medium">{formatCurrency(Number(r.amount))}</td>
                      <td className="px-5 py-3 text-muted">{r.hours ? `${r.hours} uur` : ""}</td>
                      <td className="px-5 py-3 text-muted">{r.note}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <form action={deleteIncome.bind(null, r.id)} className="inline">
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
          </div>
        );
      })}

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Inkomsten bewerken">
        {editingRow && (
          <form
            onSubmit={(e) => handleEditSubmit(editingRow.id, e)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Input label="Week van" type="date" name="week_start" defaultValue={editingRow.week_start} required />
            <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={editingRow.amount} required />
            <Input label="Uren (optioneel)" type="number" name="hours" step="0.25" min="0" defaultValue={editingRow.hours ?? ""} />
            <Input label="Notitie (optioneel)" name="note" defaultValue={editingRow.note ?? ""} />
            {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
