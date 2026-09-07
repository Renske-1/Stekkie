"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import { FREQUENTIE_LABEL, monthlyAmount, type BudgetSectionRow } from "@/lib/budget";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { addBudgetSection, deleteBudgetItem, deleteBudgetSection, updateBudgetItem } from "./actions";
import AddBudgetItemForm from "./AddBudgetItemForm";

type BudgetItem = {
  id: string;
  section_id: string;
  name: string;
  amount: number;
  frequency: string;
  is_estimate: boolean;
};

function AddSectionForm({ type }: { type: "inkomsten" | "uitgaven" }) {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe hoofdpost" title="Nieuwe hoofdpost">
      <form
        action={addBudgetSection}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
      >
        <input type="hidden" name="type" value={type} />
        <div className="sm:col-span-2">
          <Input label="Naam" name="label" required />
        </div>
        {type === "uitgaven" && (
          <Select label="Soort" name="role" defaultValue="normaal">
            <option value="normaal">Normale uitgave</option>
            <option value="sparen">Sparen</option>
            <option value="wonen">Woonlasten</option>
          </Select>
        )}
        <Button type="submit" className="sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}

export default function BudgetList({
  sections,
  items,
}: {
  sections: BudgetSectionRow[];
  items: BudgetItem[];
}) {
  const [tab, setTab] = useState<"inkomsten" | "uitgaven">("inkomsten");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const editingItem = items.find((i) => i.id === editingId) ?? null;

  function toggleCollapsed(sectionId: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  }

  const bySection = new Map<string, BudgetItem[]>();
  for (const item of items) {
    const list = bySection.get(item.section_id) ?? [];
    list.push(item);
    bySection.set(item.section_id, list);
  }

  const sectionTotal = (sectionId: string, isEstimate: boolean) =>
    (bySection.get(sectionId) ?? [])
      .filter((item) => item.is_estimate === isEstimate)
      .reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

  const tabSections = sections.filter((s) => s.type === tab);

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
      <div className="flex gap-1 rounded-lg bg-surface p-1 shadow-sm sm:w-fit">
        {(["inkomsten", "uitgaven"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-1.5 text-sm capitalize transition ${
              tab === t ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:bg-black/5"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <AddBudgetItemForm sections={tabSections} />

      {tabSections.map((section) => {
        const sectionItems = bySection.get(section.id) ?? [];
        const isCollapsed = collapsed.has(section.id);
        const definitiefTotal = sectionTotal(section.id, false);
        const schattingTotal = sectionTotal(section.id, true);
        return (
          <div key={section.id} className="rounded-xl bg-surface shadow-sm">
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <button
                type="button"
                onClick={() => toggleCollapsed(section.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`shrink-0 text-muted transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                </svg>
                <h3 className="truncate text-sm font-medium text-foreground">
                  {section.label} <span className="text-muted">({sectionItems.length})</span>
                </h3>
              </button>
              <span className="shrink-0 text-right text-sm">
                <span className="font-semibold text-foreground">{formatCurrency(definitiefTotal)} / maand</span>
                {schattingTotal > 0 && (
                  <span className="block text-xs text-yellow-600">+ {formatCurrency(schattingTotal)} schatting</span>
                )}
              </span>
              <ConfirmDeleteButton
                action={deleteBudgetSection.bind(null, section.id)}
                label={`Verwijderen${sectionItems.length > 0 ? ` (${sectionItems.length} posten)` : ""}`}
                confirmText={
                  sectionItems.length > 0
                    ? `Verwijdert ook de ${sectionItems.length} posten hierin. Weet je het zeker?`
                    : undefined
                }
                className="shrink-0 text-xs text-muted hover:text-danger"
              />
            </div>
            {!isCollapsed && (sectionItems.length === 0 ? (
              <p className="border-t border-border px-5 py-4 text-sm text-muted">Nog geen posten.</p>
            ) : (
              <div className="overflow-x-auto border-t border-border">
              <table className="w-full text-sm">
                <tbody>
                  {sectionItems.map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="px-5 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setEditingId(item.id);
                          }}
                          className="text-foreground hover:text-[var(--huis-accent)] hover:underline"
                        >
                          {item.name}
                        </button>
                        {item.is_estimate && (
                          <span className="ml-2 rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-600">
                            Schatting
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-muted">
                        {formatCurrency(Number(item.amount))} / {FREQUENTIE_LABEL[item.frequency]}
                      </td>
                      <td className="px-5 py-2.5 text-right text-foreground">
                        {item.frequency === "maand"
                          ? "–"
                          : `${formatCurrency(monthlyAmount(Number(item.amount), item.frequency))} / maand`}
                      </td>
                      <td className="px-5 py-2.5 text-right whitespace-nowrap">
                        <ConfirmDeleteButton action={deleteBudgetItem.bind(null, item.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ))}
          </div>
        );
      })}

      <AddSectionForm type={tab} />

      <EditDialog open={editingItem !== null} onClose={() => setEditingId(null)} title="Post bewerken">
        {editingItem && (
          <form
            onSubmit={(e) => handleEditSubmit(editingItem.id, e)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Select label="Hoofdpost" name="section_id" defaultValue={editingItem.section_id} required>
              {tabSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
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
            <label className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
              <input
                type="checkbox"
                name="is_estimate"
                defaultChecked={editingItem.is_estimate}
                className="h-4 w-4"
              />
              Dit bedrag is nog een schatting
            </label>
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
