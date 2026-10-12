"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_LINK_LABELS, DEFAULT_NAV_GROUP_DEFS, type NavGroupDef, type NavLabels, type NavLink } from "@/lib/navigation";
import { useToast } from "@/components/ToastProvider";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { setPageHidden, updateNavGroups, updateNavLabels, updateNavOrder } from "./actions";

type Group = { id: string; label: string; links: NavLink[] };

const EMPTY_KEY_PREFIX = "__empty__:";

function DragHandle({ onPointerDown }: { onPointerDown: (e: React.PointerEvent) => void }) {
  return (
    <span
      onPointerDown={onPointerDown}
      className="shrink-0 cursor-grab touch-none p-1 text-muted active:cursor-grabbing"
      aria-hidden="true"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="9" cy="6" r="1.5" />
        <circle cx="15" cy="6" r="1.5" />
        <circle cx="9" cy="12" r="1.5" />
        <circle cx="15" cy="12" r="1.5" />
        <circle cx="9" cy="18" r="1.5" />
        <circle cx="15" cy="18" r="1.5" />
      </svg>
    </span>
  );
}

function InlineTextEdit({
  value,
  onSave,
  className,
  placeholder,
}: {
  value: string;
  onSave: (value: string) => void;
  className: string;
  placeholder?: string;
}) {
  const [text, setText] = useState(value);

  return (
    <input
      value={text}
      aria-label={placeholder ?? "Naam"}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const trimmed = text.trim();
        if (trimmed && trimmed !== value) onSave(trimmed);
        else if (!trimmed) setText(value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className={className}
    />
  );
}

export default function BeheerForm({ groups: initialGroups, hiddenPages }: { groups: Group[]; hiddenPages: string[] }) {
  const { showToast } = useToast();
  const [groups, setGroups] = useState<Group[]>(initialGroups);
  const [hidden, setHidden] = useState<Set<string>>(new Set(hiddenPages));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dragGroupId, setDragGroupId] = useState<string | null>(null);

  const groupsRef = useRef(groups);
  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);

  // Eén rijenregister over álle groepen heen (i.p.v. per groep) — nodig om ook te kunnen slepen
  // van de ene hoofdgroep (bv. Huis) naar de andere (bv. Bouw & verhuizen). Lege groepen krijgen
  // een placeholder-rij met een speciale key, zodat je er ook nog iets naartoe kunt slepen.
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const groupRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  function persistGroups(next: Group[]) {
    const defs: NavGroupDef[] = next.map((g) => ({ id: g.id, label: g.label }));
    updateNavGroups(defs).catch((err) => {
      showToast(err instanceof Error ? err.message : "Opslaan van groepen mislukt.", "error");
    });
  }

  function currentLabelOverrides(source: Group[]): NavLabels {
    const labels: NavLabels = {};
    for (const g of source) {
      for (const l of g.links) {
        if (l.label !== DEFAULT_LINK_LABELS[l.key]) labels[l.key] = l.label;
      }
    }
    return labels;
  }

  async function toggle(key: string) {
    const willHide = !hidden.has(key);
    setHidden((prev) => {
      const next = new Set(prev);
      if (willHide) next.add(key);
      else next.delete(key);
      return next;
    });
    setSavingKey(key);
    try {
      await setPageHidden(key, willHide);
    } catch {
      setHidden((prev) => {
        const next = new Set(prev);
        if (willHide) next.delete(key);
        else next.add(key);
        return next;
      });
    } finally {
      setSavingKey(null);
    }
  }

  function renameLink(key: string, newLabel: string) {
    const next = groups.map((g) => ({
      ...g,
      links: g.links.map((l) => (l.key === key ? { ...l, label: newLabel } : l)),
    }));
    setGroups(next);
    updateNavLabels(currentLabelOverrides(next)).catch((err) => {
      showToast(err instanceof Error ? err.message : "Naam opslaan mislukt.", "error");
    });
  }

  function renameGroup(id: string, newLabel: string) {
    const next = groups.map((g) => (g.id === id ? { ...g, label: newLabel } : g));
    setGroups(next);
    persistGroups(next);
  }

  function addGroup() {
    const next = [...groups, { id: crypto.randomUUID(), label: "Nieuwe groep", links: [] }];
    setGroups(next);
    persistGroups(next);
  }

  function deleteGroup(id: string) {
    return async () => {
      const next = groups.filter((g) => g.id !== id);
      setGroups(next);
      await updateNavGroups(next.map((g) => ({ id: g.id, label: g.label })));
    };
  }

  function handlePointerDown(key: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragKey(key);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragKey) return;

    let closestKey: string | null = null;
    let closestDist = Infinity;
    for (const [key, el] of rowRefs.current) {
      if (key === dragKey) continue;
      const rect = el.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      const dist = Math.abs(e.clientY - mid);
      if (dist < closestDist) {
        closestDist = dist;
        closestKey = key;
      }
    }
    if (!closestKey) return;

    const current = groupsRef.current;
    const fromGroupIndex = current.findIndex((g) => g.links.some((l) => l.key === dragKey));
    if (fromGroupIndex === -1) return;
    const draggedLink = current[fromGroupIndex].links.find((l) => l.key === dragKey)!;

    const next = current.map((g) => ({ ...g, links: g.links.filter((l) => l.key !== dragKey) }));

    let toGroupIndex: number;
    let insertIndex: number;
    if (closestKey.startsWith(EMPTY_KEY_PREFIX)) {
      const id = closestKey.slice(EMPTY_KEY_PREFIX.length);
      toGroupIndex = next.findIndex((g) => g.id === id);
      insertIndex = 0;
    } else {
      toGroupIndex = next.findIndex((g) => g.links.some((l) => l.key === closestKey));
      insertIndex = toGroupIndex === -1 ? -1 : next[toGroupIndex].links.findIndex((l) => l.key === closestKey);
    }
    if (toGroupIndex === -1) return;

    next[toGroupIndex].links.splice(insertIndex, 0, draggedLink);
    setGroups(next);
  }

  function handlePointerUp() {
    if (!dragKey) return;
    setDragKey(null);
    const navOrder = Object.fromEntries(groupsRef.current.map((g) => [g.id, g.links.map((l) => l.key)]));
    updateNavOrder(navOrder).catch((err) => {
      showToast(err instanceof Error ? err.message : "Volgorde opslaan mislukt.", "error");
    });
  }

  function handleGroupPointerDown(id: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragGroupId(id);
  }

  function handleGroupPointerMove(e: React.PointerEvent) {
    if (!dragGroupId) return;

    let closestId: string | null = null;
    let closestDist = Infinity;
    for (const [id, el] of groupRowRefs.current) {
      if (id === dragGroupId) continue;
      const rect = el.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      const dist = Math.abs(e.clientY - mid);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = id;
      }
    }
    if (!closestId) return;

    const current = groupsRef.current;
    const fromIndex = current.findIndex((g) => g.id === dragGroupId);
    const toIndex = current.findIndex((g) => g.id === closestId);
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

    const next = [...current];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setGroups(next);
  }

  function handleGroupPointerUp() {
    if (!dragGroupId) return;
    setDragGroupId(null);
    persistGroups(groupsRef.current);
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div
          key={group.id}
          ref={(el) => {
            if (el) groupRowRefs.current.set(group.id, el);
            else groupRowRefs.current.delete(group.id);
          }}
          onPointerMove={handleGroupPointerMove}
          onPointerUp={handleGroupPointerUp}
          onPointerCancel={handleGroupPointerUp}
          className={`rounded-xl bg-surface shadow-sm ${dragGroupId === group.id ? "bg-black/5" : ""}`}
        >
          <div className="flex items-center gap-2 px-5 pt-3">
            <DragHandle onPointerDown={(e) => handleGroupPointerDown(group.id, e)} />
            <InlineTextEdit
              value={group.label}
              onSave={(v) => renameGroup(group.id, v)}
              className="min-w-0 flex-1 bg-transparent text-xs font-semibold tracking-wide text-muted uppercase focus:text-foreground focus:outline-none"
            />
            {group.links.length === 0 && !DEFAULT_NAV_GROUP_DEFS.some((d) => d.id === group.id) && (
              <ConfirmDeleteButton
                action={deleteGroup(group.id)}
                confirmText="Groep verwijderen?"
                className="shrink-0 text-xs text-muted hover:text-danger"
              />
            )}
          </div>
          <p className="px-5 pt-1 pb-1 pl-11 text-xs text-muted">Sleep aan de stippen om te herschikken.</p>
          <ul className="divide-y divide-border">
            {group.links.map((link) => {
              const isHidden = hidden.has(link.key);
              return (
                <li
                  key={link.key}
                  ref={(el) => {
                    if (el) rowRefs.current.set(link.key, el);
                    else rowRefs.current.delete(link.key);
                  }}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`flex items-center gap-3 px-5 py-3 ${dragKey === link.key ? "bg-black/5" : ""}`}
                >
                  <DragHandle onPointerDown={(e) => handlePointerDown(link.key, e)} />
                  <InlineTextEdit
                    value={link.label}
                    onSave={(v) => renameLink(link.key, v)}
                    placeholder={DEFAULT_LINK_LABELS[link.key]}
                    className="min-w-0 flex-1 bg-transparent text-sm text-foreground focus:outline-none focus:underline"
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!isHidden}
                    onClick={() => toggle(link.key)}
                    disabled={savingKey === link.key}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
                      isHidden ? "bg-black/15" : "bg-[var(--huis-accent)]"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        isHidden ? "translate-x-0.5" : "translate-x-5"
                      }`}
                    />
                  </button>
                </li>
              );
            })}
            {group.links.length === 0 && (
              <li
                ref={(el) => {
                  const key = `${EMPTY_KEY_PREFIX}${group.id}`;
                  if (el) rowRefs.current.set(key, el);
                  else rowRefs.current.delete(key);
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="px-5 py-4 text-sm text-muted"
              >
                Sleep hier een pagina naartoe.
              </li>
            )}
          </ul>
        </div>
      ))}

      <button
        type="button"
        onClick={addGroup}
        className="w-fit rounded-lg px-3 py-2 text-sm text-muted hover:bg-black/5 hover:text-foreground"
      >
        + Nieuwe groep
      </button>
    </div>
  );
}
