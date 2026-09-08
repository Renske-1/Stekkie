"use client";

import { useEffect, useRef, useState } from "react";
import type { NavLink } from "@/lib/navigation";
import { setPageHidden, updateNavOrder } from "./actions";

type Group = { label: string; links: NavLink[] };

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

function GroupSection({
  group,
  hidden,
  savingKey,
  onToggle,
  onReorder,
}: {
  group: Group;
  hidden: Set<string>;
  savingKey: string | null;
  onToggle: (key: string) => void;
  onReorder: (groupLabel: string, links: NavLink[]) => void;
}) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const linksRef = useRef(group.links);
  useEffect(() => {
    linksRef.current = group.links;
  }, [group.links]);

  function handlePointerDown(key: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragKey(key);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragKey) return;
    const pointerY = e.clientY;
    let closestKey: string | null = null;
    let closestDist = Infinity;
    for (const [key, el] of rowRefs.current) {
      const rect = el.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      const dist = Math.abs(pointerY - mid);
      if (dist < closestDist) {
        closestDist = dist;
        closestKey = key;
      }
    }
    if (!closestKey || closestKey === dragKey) return;

    const current = linksRef.current;
    const fromIndex = current.findIndex((l) => l.key === dragKey);
    const toIndex = current.findIndex((l) => l.key === closestKey);
    if (fromIndex === -1 || toIndex === -1) return;

    const next = [...current];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onReorder(group.label, next);
  }

  function handlePointerUp() {
    setDragKey(null);
  }

  return (
    <div className="rounded-xl bg-surface shadow-sm">
      <h3 className="px-5 pt-3 text-xs font-semibold tracking-wide text-muted uppercase">{group.label}</h3>
      <p className="px-5 pb-1 text-xs text-muted">Sleep aan de stippen om de volgorde in de zijbalk aan te passen.</p>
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
              <span className="flex-1 text-sm text-foreground">{link.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={!isHidden}
                onClick={() => onToggle(link.key)}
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
  );
}

export default function BeheerForm({ groups, hiddenPages }: { groups: Group[]; hiddenPages: string[] }) {
  const [groupLinks, setGroupLinks] = useState<Record<string, NavLink[]>>(
    Object.fromEntries(groups.map((g) => [g.label, g.links])),
  );
  const [hidden, setHidden] = useState<Set<string>>(new Set(hiddenPages));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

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

  function reorder(groupLabel: string, links: NavLink[]) {
    setGroupLinks((prev) => ({ ...prev, [groupLabel]: links }));

    // Tijdens het slepen komen hier veel tussentijdse volgordes voorbij — pas opslaan na een korte
    // stilte, niet bij elke aanraakbeweging.
    clearTimeout(saveTimers.current[groupLabel]);
    saveTimers.current[groupLabel] = setTimeout(() => {
      updateNavOrder(
        groupLabel,
        links.map((l) => l.key),
      ).catch(() => {
        // Bij een fout blijft de nieuwe volgorde lokaal zichtbaar; een paginaherlaad herstelt de
        // laatst opgeslagen volgorde. Niet kritiek genoeg voor een aparte foutmelding hier.
      });
    }, 400);
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <GroupSection
          key={group.label}
          group={{ label: group.label, links: groupLinks[group.label] ?? group.links }}
          hidden={hidden}
          savingKey={savingKey}
          onToggle={toggle}
          onReorder={reorder}
        />
      ))}
    </div>
  );
}
