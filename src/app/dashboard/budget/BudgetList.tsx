"use client";

import { Fragment, startTransition, useOptimistic, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { formatCurrency } from "@/lib/format";
import { categoryFor, FREQUENTIE_LABEL, groupTotals, isItemCategory, ITEM_CATEGORIES, itemGroup, isSeasonal, monthsLabel, placeItem, plannedInMonth, SECTION_GROUP_LABEL, sectionGroup, type ItemCategory, type BudgetSectionRow } from "@/lib/budget";
import ScheduleFields from "./ScheduleFields";
import CategorySelect from "./CategorySelect";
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
  category?: string | null;
};

/** De soorten waar je uit kiest. Een soort van eerder (zoals Onderhoud) blijft staan zolang de subpost die nog heeft. */
function RoleOptions({ current = "normaal" }: { current?: string }) {
  const group = sectionGroup(current);
  return (
    <>
      <option value="normaal">Vaste lasten</option>
      <option value="wonen">Vaste lasten (woonlasten)</option>
      <option value="sparen">Sparen</option>
      {group !== "vast" && group !== "sparen" && <option value={current}>{SECTION_GROUP_LABEL[group]}</option>}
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
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe subpost" title="Nieuwe subpost">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
        <input type="hidden" name="type" value={type} />
        <div className="sm:col-span-2">
          <Input label="Naam" name="label" required />
        </div>
        {type === "uitgaven" && (
          <Select label="Soort" name="role" defaultValue="normaal">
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

/** Wat een post deze maand bijdraagt; null bij een gewone maandelijkse post, want dan is dat het bedrag zelf. */
function perMonthText(item: BudgetItem, month: number) {
  const planned = plannedInMonth(item, month);
  if (isSeasonal(item)) return planned > 0 ? "telt deze maand mee" : "telt deze maand niet mee";
  return item.frequency === "maand" ? null : `${formatCurrency(planned)} / maand`;
}

function ListHeading({ title, total, hint }: { title: string; total: number; hint?: string }) {
  return (
    <div className="px-1 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <span className="text-lg font-semibold text-foreground">{formatCurrency(total)} / maand</span>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Het totaal van één categorie. Met `onToggle` is het een knop die bepaalt of die categorie meetelt in Vaste lasten. */
function CategoryTotal({ label, total, included, onToggle }: { label: string; total: number; included: boolean; onToggle?: () => void }) {
  const text = (
    <span className="min-w-0">
      <span className="block text-xs text-muted">{label}</span>
      <span className={`block text-sm font-semibold ${included ? "text-foreground" : "text-muted line-through"}`}>{formatCurrency(total)}</span>
    </span>
  );
  const box = "flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2.5 text-left shadow-sm";
  if (!onToggle) return <div className={box}>{text}</div>;
  return (
    <button type="button" role="switch" aria-checked={included} aria-label={`${label} meetellen`} onClick={onToggle} className={`${box} hover:bg-black/5`}>
      {text}
      <span aria-hidden="true" className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${included ? "bg-[var(--huis-accent)]" : "bg-muted/40"}`}>
        <span className={`h-4 w-4 rounded-full bg-white transition ${included ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}

const WIDE = "(min-width: 640px)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useIsWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);

/** Een rustige kleur per categorie, zodat je op je telefoon in één oogopslag ziet wat geen vaste last is. */
const CATEGORY_STYLE: Record<ItemCategory, string> = {
  vast: "bg-black/5 text-muted",
  reservering: "bg-[#2f6fb0]/25 text-foreground",
  onderhoud: "bg-[#d99b52]/30 text-foreground",
  buffer: "bg-[#9c3f7a]/25 text-foreground",
};

/** Zonder `beforeId` verandert alleen de categorie en blijft de volgorde gelijk. */
type Move = { id: string; sectionId: string; category: ItemCategory | null; beforeId?: string | null };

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
  // Zelf open- of dichtgeklapt. Wat hier niet in staat, is op een telefoon dicht en op een groter scherm open.
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());
  const isWide = useIsWide();
  const [excluded, setExcluded] = useState<ReadonlySet<ItemCategory>>(new Set());
  const [moving, setMoving] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const { showToast } = useToast();
  // Een versleepte post staat meteen op zijn nieuwe plek; lukt opslaan niet, dan springt hij vanzelf terug.
  const [items, placeOptimistic] = useOptimistic(savedItems, (list, m: Move) => {
    const next = list.map((i) => (i.id === m.id ? { ...i, category: m.category } : i));
    return m.beforeId === undefined ? next : placeItem(next, m.id, m.sectionId, m.beforeId);
  });
  const { drag, handleProps } = useItemDrag(moveItem);

  function saveMove(move: Move, message: string | null) {
    startTransition(async () => {
      placeOptimistic(move);
      try {
        const { error } = await moveBudgetItem(move.id, move.sectionId, move.category, move.beforeId);
        if (error) showToast(error, "error");
        else if (message) showToast(message);
      } catch (err) {
        showToast(actionErrorMessage(err, "Verplaatsen mislukt."), "error");
      }
    });
  }

  function moveItem(id: string, target: DropTarget) {
    const item = items.find((i) => i.id === id);
    const from = sections.find((s) => s.id === item?.section_id);
    const to = sections.find((s) => s.id === target.sectionId);
    if (!item || !from || !to || target.beforeId === id) return;
    const sameSection = from.id === to.id;
    const visible = items.filter((i) => i.section_id === to.id && !i.is_estimate);
    const nextId = visible[visible.findIndex((i) => i.id === id) + 1]?.id ?? null;
    if (sameSection && target.beforeId === nextId) return;
    // De gekozen categorie verhuist mee.
    const category = sameSection && !isItemCategory(item.category) ? null : categoryFor(itemGroup(item, from), to.role);
    saveMove({ id, sectionId: to.id, category, beforeId: target.beforeId }, sameSection ? null : `${item.name} staat nu bij ${to.label}.`);
  }

  function chooseCategory(item: BudgetItem, section: BudgetSectionRow, value: string) {
    if (!isItemCategory(value)) return;
    saveMove({ id: item.id, sectionId: section.id, category: categoryFor(value, section.role) }, `${item.name} telt nu bij ${SECTION_GROUP_LABEL[value]}.`);
  }

  /** Met de pijltjestoetsen op het greepje schuift een post binnen zijn subpost. */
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
      showToast(`${roleSection.label} is aangepast.`);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const roleSection = sections.find((s) => s.id === roleSectionId) ?? null;
  const editingItem = items.find((i) => i.id === editingId) ?? null;
  const editingSection = sections.find((s) => s.id === editingItem?.section_id);

  const toggleSection = (sectionId: string, open: boolean) => setToggled((prev) => new Map(prev).set(sectionId, open));

  // Zolang stap 84 niet in de database staat, bestaat de kolom nog niet en valt er niets te kiezen.
  const canCategorize = tab === "uitgaven" && savedItems.some((item) => item.category !== undefined);

  const bySection = new Map<string, BudgetItem[]>();
  for (const item of items) {
    const list = bySection.get(item.section_id) ?? [];
    list.push(item);
    bySection.set(item.section_id, list);
  }

  const sumItems = (list: BudgetItem[]) => list.reduce((sum, item) => sum + plannedInMonth(item, month), 0);

  // Alle uitgaven staan in één lijst onder Vaste lasten; alleen sparen staat er apart onder.
  const tabSections = sections.filter((s) => s.type === tab);
  const { totals, expenses } = groupTotals(tabSections, items, month);
  const extraTotals = (["reservering", "onderhoud", "buffer"] as const).filter((c) => totals[c] > 0);
  // Wat uit staat telt niet mee in de totalen van deze lijst. Alleen wat je ook kunt aanzetten, kan uit staan.
  const off = extraTotals.filter((c) => excluded.has(c));
  const counts = (item: BudgetItem, section: BudgetSectionRow) => !off.some((c) => c === itemGroup(item, section));
  const offLabels = new Intl.ListFormat("nl").format(off.map((c) => SECTION_GROUP_LABEL[c]));

  function toggleExcluded(category: ItemCategory) {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (!next.delete(category)) next.add(category);
      return next;
    });
  }

  const cards = [false, true].flatMap((savings) =>
    tabSections
      .filter((s) => (s.role === "sparen") === savings)
      .map((section, index, list) => ({
        section,
        savings,
        isFirst: index === 0,
        isLast: index === list.length - 1,
        sectionItems: (bySection.get(section.id) ?? []).filter((item) => !item.is_estimate),
      })),
  );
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

      <AddBudgetItemForm sections={tabSections} canCategorize={canCategorize} />

      {pendingItems.length > 0 && (
        <div className="rounded-xl border-l-4 border-yellow-500 bg-yellow-500/5 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-foreground">Nog te bevestigen ({pendingItems.length})</h2>
            <span className="text-sm font-semibold text-yellow-700">{formatCurrency(totaalPending)} / maand</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Schattingen — ze tellen nog niet mee in de bedragen op deze pagina. Klopt het bedrag, tik dan op
            Bevestigen; wil je het aanpassen, tik dan op de naam. De post verschijnt dan vanzelf bij zijn subpost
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

      {cards.map(({ section, savings, sectionItems, isFirst, isLast }) => {
        const allSectionItems = bySection.get(section.id) ?? [];
        const chosen = toggled.get(section.id);
        const isOpen = chosen ?? isWide;
        // Zolang je niets koos beslist de schermbreedte, via CSS: zo verspringt er niets bij het laden.
        const bodyClass = chosen === undefined ? "hidden sm:block" : chosen ? "" : "hidden";
        // De knoppen van een dichtgeklapte subpost staan op een telefoon alleen maar in de weg.
        const toolsClass = chosen ? "flex" : "hidden sm:flex";
        const isTarget = drag?.target?.sectionId === section.id;
        return (
          <Fragment key={section.id}>
          {tab === "uitgaven" && isFirst && (
            <ListHeading
              title={savings ? "Sparen" : "Vaste lasten"}
              total={savings ? totals.sparen : off.reduce((sum, c) => sum - totals[c], expenses)}
              hint={!savings && off.length > 0 ? `Zonder ${offLabels}. Met alles erbij is het ${formatCurrency(expenses)}.` : undefined}
            />
          )}
          {tab === "uitgaven" && isFirst && !savings && extraTotals.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <CategoryTotal label="Alleen vaste lasten" total={totals.vast} included />
              {extraTotals.map((c) => (
                <CategoryTotal key={c} label={SECTION_GROUP_LABEL[c]} total={totals[c]} included={!excluded.has(c)} onToggle={() => toggleExcluded(c)} />
              ))}
            </div>
          )}
          <div
            data-section-id={section.id}
            className={`rounded-xl bg-surface shadow-sm ${isFirst ? "" : "max-sm:-mt-5"} ${isTarget ? "outline-2 outline-[var(--huis-accent)]" : ""}`}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
              <div className={`${toolsClass} shrink-0 flex-col`} role="group" aria-label={`Volgorde van ${section.label}`}>
                <button
                  type="button"
                  disabled={moving || isFirst}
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
                  disabled={moving || isLast}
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
                onClick={() => toggleSection(section.id, !isOpen)}
                aria-expanded={isOpen}
                className="flex min-w-[7rem] flex-1 items-center gap-2 text-left max-sm:py-1"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`shrink-0 text-muted transition-transform ${chosen === undefined ? "-rotate-90 sm:rotate-0" : chosen ? "" : "-rotate-90"}`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                </svg>
                <h3 className="truncate text-sm font-medium text-foreground">
                  {section.label} <span className="text-muted">({sectionItems.length})</span>
                </h3>
              </button>
              <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:shrink-0">
              <span className="shrink-0 text-right text-sm font-semibold text-foreground">
                {formatCurrency(sumItems(sectionItems.filter((item) => counts(item, section))))}
                <span className="max-sm:hidden"> / maand</span>
              </span>
              <span className={`${toolsClass} flex-wrap items-center gap-x-3`}>
              {section.type === "uitgaven" && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setRoleSectionId(section.id);
                  }}
                  aria-label={`${section.label} van soort veranderen`}
                  className="shrink-0 text-xs text-muted hover:text-foreground"
                >
                  Soort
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
              </span>
              </div>
            </div>
            <div className={bodyClass}>
            {sectionItems.length === 0 ? (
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
                      className={`border-b border-border last:border-0 ${drag?.id === item.id ? "opacity-40" : counts(item, section) ? "" : "opacity-50"} ${
                        !isTarget || !drag?.target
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
                          className="text-left text-foreground hover:text-[var(--huis-accent)] hover:underline"
                        >
                          {item.name}
                        </button>
                        {canCategorize && !savings && (
                          // Het lijstje ligt onzichtbaar over het label: zo blijft het label klein, zonder dat een iPhone inzoomt.
                          <span className={`relative mt-1 block w-fit rounded-full px-2 py-0.5 text-xs focus-within:outline-2 focus-within:outline-[var(--huis-accent)] ${CATEGORY_STYLE[itemGroup(item, section) as ItemCategory]}`}>
                          {SECTION_GROUP_LABEL[itemGroup(item, section)]}
                          <select
                            value={itemGroup(item, section)}
                            onChange={(e) => chooseCategory(item, section, e.target.value)}
                            aria-label={`Categorie van ${item.name}`}
                            className="absolute -inset-y-1.5 inset-x-0 w-full cursor-pointer opacity-0"
                          >
                            {ITEM_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {SECTION_GROUP_LABEL[c]}
                              </option>
                            ))}
                          </select>
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 sm:px-5 text-muted">
                        {formatCurrency(Number(item.amount))} {isSeasonal(item) ? `in ${monthsLabel(item.months!)}` : `/ ${FREQUENTIE_LABEL[item.frequency]}`}
                        {item.pay_day ? ` · op de ${item.pay_day}e` : ""}
                        <span className="block text-xs text-foreground sm:hidden">{perMonthText(item, month)}</span>
                      </td>
                      <td className="hidden px-5 py-2.5 text-right text-foreground sm:table-cell">{perMonthText(item, month) ?? "–"}</td>
                      <td className="px-2 py-2.5 sm:px-5 text-right whitespace-nowrap">
                        <span className="hidden sm:inline">
                          <ConfirmDeleteButton action={deleteBudgetItem.bind(null, item.id)} />
                        </span>
                        <span className="sm:hidden">
                          <ConfirmDeleteButton
                            action={deleteBudgetItem.bind(null, item.id)}
                            label="✕"
                            ariaLabel={`${item.name} verwijderen`}
                            className="h-9 w-8 text-sm text-muted hover:text-danger"
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
            </div>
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

      <EditDialog open={roleSection !== null} onClose={() => setRoleSectionId(null)} title={`${roleSection?.label ?? "Subpost"} aanpassen`}>
        {roleSection && (
          <form key={roleSection.id} onSubmit={handleRoleSubmit} className="flex flex-col gap-4">
            <Select label="Soort" id="section-role" name="role" defaultValue={roleSection.role}>
              <RoleOptions current={roleSection.role} />
            </Select>
            <p className="text-xs text-muted">Woonlasten tellen mee in de Woonlastencheck op je overzicht. Sparen staat apart onder je vaste lasten.</p>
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
            <Select label="Subpost" name="section_id" defaultValue={editingItem.section_id} required>
              {tabSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Input label="Naam" name="name" defaultValue={editingItem.name} required />
            <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={editingItem.amount} required />
            {canCategorize && <CategorySelect key={`cat-${editingItem.id}`} defaultValue={editingSection ? itemGroup(editingItem, editingSection) : undefined} />}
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
