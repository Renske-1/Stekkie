"use client";

import { useState } from "react";
import Link from "next/link";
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addBudgetSection(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe hoofdpost" title="Nieuwe hoofdpost">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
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
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}

export default function BudgetList({
  sections,
  items,
  extraInkomstenPer4Weken,
}: {
  sections: BudgetSectionRow[];
  items: BudgetItem[];
  extraInkomstenPer4Weken: number;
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

  const sectionTotal = (sectionId: string) =>
    (bySection.get(sectionId) ?? [])
      .filter((item) => !item.is_estimate)
      .reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

  const tabSections = sections.filter((s) => s.type === tab);
  const sectionById = new Map(tabSections.map((s) => [s.id, s]));

  const pendingItems = items.filter((item) => item.is_estimate && sectionById.has(item.section_id));
  const totaalPending = pendingItems.reduce((sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency), 0);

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

      {tab === "inkomsten" && extraInkomstenPer4Weken > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-5 shadow-sm">
          <div>
            <h2 className="text-sm font-medium text-foreground">Extra inkomsten (gemiddeld per 4 weken)</h2>
            <p className="mt-1 text-xs text-muted">
              Gemiddelde van de laatste 3 periodes van 4 weken, automatisch meegeteld in het inkomen hierboven —
              bewerk losse weken via{" "}
              <Link href="/dashboard/extra-inkomsten" className="text-[var(--huis-accent)] hover:underline">
                Extra inkomsten
              </Link>
              .
            </p>
          </div>
          <span className="text-sm font-semibold text-[var(--huis-groen)]">
            {formatCurrency(extraInkomstenPer4Weken)} / 4 weken
          </span>
        </div>
      )}

      {pendingItems.length > 0 && (
        <div className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-foreground">Nog te bevestigen ({pendingItems.length})</h2>
            <span className="text-sm font-semibold text-yellow-700">{formatCurrency(totaalPending)} / maand</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Schattingen — ze tellen nog niet mee in de bedragen op deze pagina. Klik op een post om het echte
            bedrag in te vullen; hij verschijnt dan vanzelf bij zijn hoofdpost hieronder.
          </p>
          <div className="mt-3 flex flex-col divide-y divide-border">
            {pendingItems.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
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
                <span className="text-xs text-muted">{sectionById.get(item.section_id)?.label}</span>
                <span className="text-foreground">
                  {formatCurrency(Number(item.amount))} / {FREQUENTIE_LABEL[item.frequency]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tabSections.map((section) => {
        const sectionItems = (bySection.get(section.id) ?? []).filter((item) => !item.is_estimate);
        const allSectionItems = bySection.get(section.id) ?? [];
        const isCollapsed = collapsed.has(section.id);
        const definitiefTotal = sectionTotal(section.id);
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
              <span className="shrink-0 text-right text-sm font-semibold text-foreground">
                {formatCurrency(definitiefTotal)} / maand
              </span>
              <ConfirmDeleteButton
                action={deleteBudgetSection.bind(null, section.id)}
                label={`Verwijderen${allSectionItems.length > 0 ? ` (${allSectionItems.length} posten)` : ""}`}
                confirmText={
                  allSectionItems.length > 0
                    ? `Verwijdert ook de ${allSectionItems.length} posten hierin. Weet je het zeker?`
                    : undefined
                }
                className="shrink-0 text-xs text-muted hover:text-danger"
              />
            </div>
            {!isCollapsed && (sectionItems.length === 0 ? (
              <p className="border-t border-border px-5 py-4 text-sm text-muted">
                {allSectionItems.length > 0 ? "Alle posten hierin staan nog bij “Nog te bevestigen” hierboven." : "Nog geen posten."}
              </p>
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
