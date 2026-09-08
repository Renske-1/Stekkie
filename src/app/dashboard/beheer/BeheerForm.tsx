"use client";

import { useEffect, useRef, useState } from "react";
import type { NavLink } from "@/lib/navigation";
import { setPageHidden, updateNavOrder } from "./actions";

type Group = { label: string; links: NavLink[] };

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

export default function BeheerForm({ groups: initialGroups, hiddenPages }: { groups: Group[]; hiddenPages: string[] }) {
  const [groups, setGroups] = useState<Group[]>(initialGroups);
  const [hidden, setHidden] = useState<Set<string>>(new Set(hiddenPages));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);

  const groupsRef = useRef(groups);
  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);

  // Eén rijenregister over álle groepen heen (i.p.v. per groep) — nodig om ook te kunnen slepen
  // van de ene hoofdgroep (bv. Huis) naar de andere (bv. Bouw & verhuizen). Lege groepen krijgen
  // een placeholder-rij met een speciale key, zodat je er ook nog iets naartoe kunt slepen.
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());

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
      const label = closestKey.slice(EMPTY_KEY_PREFIX.length);
      toGroupIndex = next.findIndex((g) => g.label === label);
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
    const navOrder = Object.fromEntries(groupsRef.current.map((g) => [g.label, g.links.map((l) => l.key)]));
    updateNavOrder(navOrder).catch(() => {
      // Bij een fout blijft de nieuwe indeling lokaal zichtbaar; een paginaherlaad herstelt de
      // laatst opgeslagen indeling. Niet kritiek genoeg voor een aparte foutmelding hier.
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.label} className="rounded-xl bg-surface shadow-sm">
          <h3 className="px-5 pt-3 text-xs font-semibold tracking-wide text-muted uppercase">{group.label}</h3>
          <p className="px-5 pb-1 text-xs text-muted">
            Sleep aan de stippen om te herschikken — ook naar een andere groep.
          </p>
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
                  const key = `${EMPTY_KEY_PREFIX}${group.label}`;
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
    </div>
  );
}
