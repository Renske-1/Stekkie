"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_LINK_LABELS, type NavLabels, type NavSection } from "@/lib/navigation";
import { useToast } from "@/components/ToastProvider";
import { setPageHidden, updateNavLabels, updateNavOrder } from "./actions";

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

/**
 * Per menuknop de tabbladen: aan/uit, een eigen naam en de volgorde. Een tabblad blijft altijd bij zijn eigen knop;
 * slepen kan alleen binnen een knop.
 */
export default function BeheerForm({ groups: initialGroups, hiddenPages }: { groups: NavSection[]; hiddenPages: string[] }) {
  const { showToast } = useToast();
  const [groups, setGroups] = useState<NavSection[]>(initialGroups);
  const [hidden, setHidden] = useState<Set<string>>(new Set(hiddenPages));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);

  const groupsRef = useRef(groups);
  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);

  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  function currentLabelOverrides(source: NavSection[]): NavLabels {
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
    const flip = (hide: boolean) =>
      setHidden((prev) => {
        const next = new Set(prev);
        if (hide) next.add(key);
        else next.delete(key);
        return next;
      });
    flip(willHide);
    setSavingKey(key);
    try {
      await setPageHidden(key, willHide);
    } catch {
      flip(!willHide);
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

  function handlePointerDown(key: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragKey(key);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragKey) return;
    const current = groupsRef.current;
    const groupIndex = current.findIndex((g) => g.links.some((l) => l.key === dragKey));
    if (groupIndex === -1) return;
    const links = current[groupIndex].links;

    let closestKey: string | null = null;
    let closestDist = Infinity;
    for (const link of links) {
      const el = rowRefs.current.get(link.key);
      if (!el || link.key === dragKey) continue;
      const rect = el.getBoundingClientRect();
      const dist = Math.abs(e.clientY - (rect.top + rect.height / 2));
      if (dist < closestDist) {
        closestDist = dist;
        closestKey = link.key;
      }
    }
    if (!closestKey) return;

    const dragged = links.find((l) => l.key === dragKey)!;
    const rest = links.filter((l) => l.key !== dragKey);
    rest.splice(rest.findIndex((l) => l.key === closestKey), 0, dragged);
    const next = current.map((g, i) => (i === groupIndex ? { ...g, links: rest } : g));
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

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.id} className="rounded-xl bg-surface shadow-sm">
          <p className="px-5 pt-3 text-xs font-semibold tracking-wide text-muted uppercase">{group.label}</p>
          <p className="px-5 pt-1 pb-1 text-xs text-muted">Sleep aan de stippen om de tabbladen te herschikken.</p>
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
                    aria-label={`${link.label} tonen`}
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
          </ul>
        </div>
      ))}
    </div>
  );
}
