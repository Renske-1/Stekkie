"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import {
  BUDGET_SECTIONS,
  BUDGET_SECTION_LABEL,
  FREQUENTIE_LABEL,
  monthlyAmount,
} from "@/lib/budget";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteBudgetItem, updateBudgetItem } from "./actions";

type BudgetItem = {
  id: string;
  section: string;
  name: string;
  amount: number;
  frequency: string;
};

export default function BudgetList({ items }: { items: BudgetItem[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingItem = items.find((i) => i.id === editingId) ?? null;

  const bySection = new Map<string, BudgetItem[]>();
  for (const item of items) {
    const list = bySection.get(item.section) ?? [];
    list.push(item);
    bySection.set(item.section, list);
  }

  const sectionTotal = (section: string) =>
    (bySection.get(section) ?? []).reduce(
      (sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency),
      0,
    );

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateBudgetItem(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {BUDGET_SECTIONS.map((section) => {
        const sectionItems = bySection.get(section) ?? [];
        return (
          <div key={section} className="rounded-xl bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h3 className="text-sm font-medium text-foreground">{BUDGET_SECTION_LABEL[section]}</h3>
              <span className="text-sm font-semibold text-foreground">
                {formatCurrency(sectionTotal(section))} / maand
              </span>
            </div>
            {sectionItems.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">Nog geen posten.</p>
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody>
                  {sectionItems.map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="px-5 py-2.5">{item.name}</td>
                      <td className="px-5 py-2.5 text-muted">
                        {formatCurrency(Number(item.amount))} / {FREQUENTIE_LABEL[item.frequency]}
                      </td>
                      <td className="px-5 py-2.5 text-right text-foreground">
                        {item.frequency === "maand"
                          ? "–"
                          : `${formatCurrency(monthlyAmount(Number(item.amount), item.frequency))} / maand`}
                      </td>
                      <td className="px-5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setEditingId(item.id);
                          }}
                          className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                        >
                          Bewerken
                        </button>
                        <form action={deleteBudgetItem.bind(null, item.id)} className="inline">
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
            )}
          </div>
        );
      })}

      <EditDialog open={editingItem !== null} onClose={() => setEditingId(null)} title="Post bewerken">
        {editingItem && (
          <form
            onSubmit={(e) => handleEditSubmit(editingItem.id, e)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Select label="Categorie" name="section" defaultValue={editingItem.section} required>
              {BUDGET_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {BUDGET_SECTION_LABEL[s]}
                </option>
              ))}
            </Select>
            <Input label="Naam" name="name" defaultValue={editingItem.name} required />
            <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={editingItem.amount} required />
            <Select label="Frequentie" name="frequency" defaultValue={editingItem.frequency} required>
              {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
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
