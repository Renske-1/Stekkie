"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import { FREQUENTIE_LABEL, isSeasonal, monthsLabel, plannedInMonth, type BudgetSectionRow } from "@/lib/budget";
import ScheduleFields from "./ScheduleFields";
import { actionErrorMessage } from "@/lib/clientErrors";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { useToast } from "@/components/ToastProvider";
import {
  addBudgetSection,
  deleteBudgetItem,
  confirmBudgetItem,
  deleteBudgetSection,
  moveBudgetSection,
  updateBudgetItem,
} from "./actions";
import AddBudgetItemForm from "./AddBudgetItemForm";

type BudgetItem = {
  id: string;
  section_id: string;
  name: string;
  amount: number;
  frequency: string;
  months?: number[] | null;
  pay_day?: number | null;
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
      setError(actionErrorMessage(err, "Opslaan mislukt."));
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
  month,
}: {
  sections: BudgetSectionRow[];
  items: BudgetItem[];
  /** De lopende maand (1-12): posten die alleen in bepaalde maanden tellen, tellen alleen daarin mee. */
  month: number;
}) {
  const [tab, setTab] = useState<"inkomsten" | "uitgaven">("inkomsten");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [moving, setMoving] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const { showToast } = useToast();

  async function handleConfirm(id: string) {
    setConfirmingId(id);
    try {
      await confirmBudgetItem(id);
      showToast("Bevestigd. Het bedrag telt nu mee.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Bevestigen mislukt."), "error");
    } finally {
      setConfirmingId(null);
    }
  }

  async function handleMove(id: string, direction: "up" | "down") {
    setMoving(true);
    try {
      await moveBudgetSection(id, direction);
    } catch (err) {
      showToast(actionErrorMessage(err, "Verplaatsen mislukt."), "error");
    } finally {
      setMoving(false);
    }
  }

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
      .reduce((sum, item) => sum + plannedInMonth(item, month), 0);

  const tabSections = sections.filter((s) => s.type === tab);
  const sectionById = new Map(tabSections.map((s) => [s.id, s]));

  const pendingItems = items.filter((item) => item.is_estimate && sectionById.has(item.section_id));
  const totaalPending = pendingItems.reduce((sum, item) => sum + plannedInMonth(item, month), 0);

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateBudgetItem(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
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

      {pendingItems.length > 0 && (
        <div className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-foreground">Nog te bevestigen ({pendingItems.length})</h2>
            <span className="text-sm font-semibold text-yellow-700">{formatCurrency(totaalPending)} / maand</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Schattingen — ze tellen nog niet mee in de bedragen op deze pagina. Klopt het bedrag, tik dan op
            Bevestigen; wil je het aanpassen, tik dan op de naam. De post verschijnt dan vanzelf bij zijn hoofdpost
            hieronder.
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
                  {formatCurrency(Number(item.amount))} {isSeasonal(item) ? `in ${monthsLabel(item.months!)}` : `/ ${FREQUENTIE_LABEL[item.frequency]}`}
                </span>
                <button
                  type="button"
                  disabled={confirmingId === item.id}
                  onClick={() => handleConfirm(item.id)}
                  className="rounded-lg border border-border px-3 py-1 text-xs text-[var(--huis-accent)] hover:bg-black/5 disabled:opacity-60"
                >
                  {confirmingId === item.id ? "Bezig…" : "Bevestigen"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tabSections.map((section, sectionIndex) => {
        const sectionItems = (bySection.get(section.id) ?? []).filter((item) => !item.is_estimate);
        const allSectionItems = bySection.get(section.id) ?? [];
        const isCollapsed = collapsed.has(section.id);
        const definitiefTotal = sectionTotal(section.id);
        return (
          <div key={section.id} className="rounded-xl bg-surface shadow-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
              <div className="flex shrink-0 flex-col" role="group" aria-label={`Volgorde van ${section.label}`}>
                <button
                  type="button"
                  disabled={moving || sectionIndex === 0}
                  onClick={() => handleMove(section.id, "up")}
                  aria-label={`${section.label} omhoog`}
                  className="flex h-5 w-6 items-center justify-center rounded text-muted hover:bg-black/5 hover:text-foreground disabled:opacity-25"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 15l6-6 6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  disabled={moving || sectionIndex === tabSections.length - 1}
                  onClick={() => handleMove(section.id, "down")}
                  aria-label={`${section.label} omlaag`}
                  className="flex h-5 w-6 items-center justify-center rounded text-muted hover:bg-black/5 hover:text-foreground disabled:opacity-25"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>
              <button
                type="button"
                onClick={() => toggleCollapsed(section.id)}
                className="flex min-w-[9rem] flex-1 items-center gap-2 text-left"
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
              <div className="ml-auto flex shrink-0 items-center gap-3 pl-9 sm:pl-0">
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
                        {formatCurrency(Number(item.amount))} {isSeasonal(item) ? `in ${monthsLabel(item.months!)}` : `/ ${FREQUENTIE_LABEL[item.frequency]}`}
                        {item.pay_day ? ` · op de ${item.pay_day}e` : ""}
                      </td>
                      <td className="px-5 py-2.5 text-right text-foreground">
                        {isSeasonal(item)
                          ? plannedInMonth(item, month) > 0
                            ? "telt deze maand mee"
                            : "telt deze maand niet mee"
                          : item.frequency === "maand"
                            ? "–"
                            : `${formatCurrency(plannedInMonth(item, month))} / maand`}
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
            <ScheduleFields key={editingItem.id} defaultFrequency={editingItem.frequency} defaultMonths={editingItem.months ?? null} defaultPayDay={editingItem.pay_day ?? null} />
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
