"use client";

import { Fragment, startTransition, useOptimistic, useState } from "react";
import { createPortal } from "react-dom";
import { formatCurrency } from "@/lib/format";
import { FREQUENTIE_LABEL, groupTotals, isSeasonal, monthsLabel, placeItem, plannedInMonth, SECTION_GROUP_LABEL, SECTION_GROUPS, sectionGroup, type SectionGroup, type BudgetSectionRow } from "@/lib/budget";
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
  moveBudgetItem,
  moveBudgetSection,
  setBudgetSectionRole,
  updateBudgetItem,
} from "./actions";
import AddBudgetItemForm from "./AddBudgetItemForm";
import { useItemDrag, type DropTarget } from "./useItemDrag";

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

function RoleOptions() {
  return (
    <>
      <option value="normaal">Vaste lasten</option>
      <option value="wonen">Vaste lasten (woonlasten)</option>
      <option value="reservering">Reserveringen</option>
      <option value="onderhoud">Onderhoud</option>
      <option value="buffer">Onvoorzien</option>
      <option value="sparen">Sparen</option>
    </>
  );
}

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
          <Select label="Kopje" name="role" defaultValue="normaal">
            <RoleOptions />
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

const GROUP_HINT: Record<SectionGroup, string> = {
  vast: "Wat elke maand doorloopt, zoals verzekeringen, aflossingen en energie.",
  reservering: "Potjes voor leuke dingen, zoals uitstapjes, uit eten en shoppen.",
  onderhoud: "Wat je opzij zet voor onderhoud.",
  buffer: "Extra ruimte voor onvoorziene zaken.",
  sparen: "Wat je elke maand spaart.",
};

function GroupHeading({ title, total, hint }: { title: string; total: number; hint: string }) {
  return (
    <div className="px-1 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <span className="text-lg font-semibold text-foreground">{formatCurrency(total)} / maand</span>
      </div>
      <p className="text-xs text-muted">{hint}</p>
    </div>
  );
}

export default function BudgetList({
  sections,
  items: savedItems,
  month,
}: {
  sections: BudgetSectionRow[];
  items: BudgetItem[];
  /** De lopende maand (1-12): posten die alleen in bepaalde maanden tellen, tellen alleen daarin mee. */
  month: number;
}) {
  const [tab, setTab] = useState<"inkomsten" | "uitgaven">("inkomsten");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [roleSectionId, setRoleSectionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [moving, setMoving] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const { showToast } = useToast();
  // Een versleepte post staat meteen op zijn nieuwe plek; lukt opslaan niet, dan springt hij vanzelf terug.
  const [items, placeOptimistic] = useOptimistic(savedItems, (list, m: DropTarget & { id: string }) =>
    placeItem(list, m.id, m.sectionId, m.beforeId),
  );
  const { drag, handleProps } = useItemDrag(moveItem);

  function moveItem(id: string, target: DropTarget) {
    const item = items.find((i) => i.id === id);
    const visible = items.filter((i) => i.section_id === target.sectionId && !i.is_estimate);
    const nextId = visible[visible.findIndex((i) => i.id === id) + 1]?.id ?? null;
    if (!item || target.beforeId === id || (item.section_id === target.sectionId && target.beforeId === nextId)) return;
    const label = sections.find((s) => s.id === target.sectionId)?.label;
    startTransition(async () => {
      placeOptimistic({ id, ...target });
      try {
        const { error } = await moveBudgetItem(id, target.sectionId, target.beforeId);
        if (error) showToast(error, "error");
        else if (item.section_id !== target.sectionId) showToast(`${item.name} staat nu bij ${label}.`);
      } catch (err) {
        showToast(actionErrorMessage(err, "Verplaatsen mislukt."), "error");
      }
    });
  }

  /** Met de pijltjestoetsen op het greepje schuift een post binnen zijn hoofdpost. */
  function handleHandleKey(e: React.KeyboardEvent, item: BudgetItem, list: BudgetItem[]) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const index = list.indexOf(item);
    if (e.key === "ArrowUp" ? index === 0 : index === list.length - 1) return;
    moveItem(item.id, { sectionId: item.section_id, beforeId: (e.key === "ArrowUp" ? list[index - 1] : list[index + 2])?.id ?? null });
  }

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

  async function handleRoleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!roleSection) return;
    const role = String(new FormData(e.currentTarget).get("role"));
    setSaving(true);
    setError(null);
    try {
      const result = await setBudgetSectionRole(roleSection.id, role);
      if (result.error) return setError(result.error);
      setRoleSectionId(null);
      showToast(`${roleSection.label} staat nu bij ${SECTION_GROUP_LABEL[sectionGroup(role)]}.`);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const roleSection = sections.find((s) => s.id === roleSectionId) ?? null;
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

  // Uitgaven staan per kopje bij elkaar, in een vaste volgorde.
  const ofTab = sections.filter((s) => s.type === tab);
  const groups = SECTION_GROUPS.map((key) => ofTab.filter((s) => sectionGroup(s.role) === key));
  const tabSections = groups.flat();
  const showHeadings = groupTotals(ofTab, {}).split;
  const sumOf = (list: BudgetSectionRow[]) => list.reduce((sum, s) => sum + sectionTotal(s.id), 0);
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

      {tabSections.map((section) => {
        const groupKey = sectionGroup(section.role);
        const group = groups[SECTION_GROUPS.indexOf(groupKey)];
        const sectionIndex = group.indexOf(section);
        const sectionItems = (bySection.get(section.id) ?? []).filter((item) => !item.is_estimate);
        const allSectionItems = bySection.get(section.id) ?? [];
        const isCollapsed = collapsed.has(section.id);
        const definitiefTotal = sectionTotal(section.id);
        return (
          <Fragment key={section.id}>
          {showHeadings && sectionIndex === 0 && (
            <GroupHeading
              title={SECTION_GROUP_LABEL[groupKey]}
              total={sumOf(group)}
              hint={GROUP_HINT[groupKey]}
            />
          )}
          <div
            data-section-id={section.id}
            className={`rounded-xl bg-surface shadow-sm ${drag?.target?.sectionId === section.id ? "outline-2 outline-[var(--huis-accent)]" : ""}`}
          >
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
                  disabled={moving || sectionIndex === group.length - 1}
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
              <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1 pl-9 sm:shrink-0 sm:pl-0">
              <span className="shrink-0 text-right text-sm font-semibold text-foreground">
                {formatCurrency(definitiefTotal)} / maand
              </span>
              {section.type === "uitgaven" && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setRoleSectionId(section.id);
                  }}
                  aria-label={`${section.label} onder een ander kopje zetten`}
                  className="shrink-0 text-xs text-muted hover:text-foreground"
                >
                  Kopje
                </button>
              )}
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
                  {sectionItems.map((item, itemIndex) => (
                    <tr
                      key={item.id}
                      data-item-id={item.id}
                      className={`border-b border-border last:border-0 ${drag?.id === item.id ? "opacity-40" : ""} ${
                        drag?.target?.sectionId !== section.id
                          ? ""
                          : drag.target.beforeId === item.id
                            ? "shadow-[inset_0_3px_0_var(--huis-accent)]"
                            : drag.target.beforeId === null && itemIndex === sectionItems.length - 1
                              ? "shadow-[inset_0_-3px_0_var(--huis-accent)]"
                              : ""
                      }`}
                    >
                      <td className="w-8 pl-2">
                        <button
                          type="button"
                          {...handleProps(item.id)}
                          onKeyDown={(e) => handleHandleKey(e, item, sectionItems)}
                          aria-label={`${item.name} verslepen`}
                          title="Sleep naar een andere plek"
                          className="flex h-9 w-8 cursor-grab touch-none items-center justify-center text-muted select-none [-webkit-touch-callout:none] hover:text-foreground active:cursor-grabbing"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <circle cx="8" cy="5" r="2" /><circle cx="16" cy="5" r="2" />
                            <circle cx="8" cy="12" r="2" /><circle cx="16" cy="12" r="2" />
                            <circle cx="8" cy="19" r="2" /><circle cx="16" cy="19" r="2" />
                          </svg>
                        </button>
                      </td>
                      <td className="py-2.5 pr-2 pl-1 sm:pr-5">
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
                      <td className="px-2 py-2.5 sm:px-5 text-muted">
                        {formatCurrency(Number(item.amount))} {isSeasonal(item) ? `in ${monthsLabel(item.months!)}` : `/ ${FREQUENTIE_LABEL[item.frequency]}`}
                        {item.pay_day ? ` · op de ${item.pay_day}e` : ""}
                      </td>
                      <td className="px-2 py-2.5 sm:px-5 text-right text-foreground">
                        {isSeasonal(item)
                          ? plannedInMonth(item, month) > 0
                            ? "telt deze maand mee"
                            : "telt deze maand niet mee"
                          : item.frequency === "maand"
                            ? "–"
                            : `${formatCurrency(plannedInMonth(item, month))} / maand`}
                      </td>
                      <td className="px-2 py-2.5 sm:px-5 text-right whitespace-nowrap">
                        <ConfirmDeleteButton action={deleteBudgetItem.bind(null, item.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ))}
          </div>
          </Fragment>
        );
      })}

      {drag &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 rounded-lg bg-[var(--huis-accent)] px-3 py-1.5 text-sm text-white shadow-lg"
            style={{ left: drag.x + 14, top: drag.y - 40 }}
          >
            {items.find((i) => i.id === drag.id)?.name}
          </div>,
          document.body,
        )}

      <AddSectionForm type={tab} />

      <EditDialog open={roleSection !== null} onClose={() => setRoleSectionId(null)} title={`${roleSection?.label ?? "Hoofdpost"} verplaatsen`}>
        {roleSection && (
          <form key={roleSection.id} onSubmit={handleRoleSubmit} className="flex flex-col gap-4">
            <Select label="Onder welk kopje?" id="section-role" name="role" defaultValue={roleSection.role}>
              <RoleOptions />
            </Select>
            <p className="text-xs text-muted">Alle posten in deze hoofdpost gaan mee.</p>
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>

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
