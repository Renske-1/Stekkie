"use client";

import { useEffect, useRef, useState } from "react";
import type { SectionGroup } from "@/lib/budget";

export type DropTarget = { sectionId: string; group: SectionGroup; beforeId: string | null };
type Drag = { id: string; x: number; y: number; target: DropTarget | null };

const EDGE = 90;

/** Waar komt de post terecht als je op dit punt loslaat? `beforeId` null is onderaan de hoofdpost. */
function targetAt(x: number, y: number): DropTarget | null {
  const el = document.elementFromPoint(x, y);
  const card = el?.closest<HTMLElement>("[data-section-id]");
  if (!card) return null;
  const sectionId = card.dataset.sectionId!;
  const group = card.dataset.group as SectionGroup;
  const row = el!.closest<HTMLElement>("[data-item-id]");
  if (!row) return { sectionId, group, beforeId: null };
  const box = row.getBoundingClientRect();
  if (y < box.top + box.height / 2) return { sectionId, group, beforeId: row.dataset.itemId! };
  return { sectionId, group, beforeId: (row.nextElementSibling as HTMLElement | null)?.dataset.itemId ?? null };
}

/**
 * Slepen met pointer events, omdat het gewone slepen van de browser niet werkt op een telefoon. Alleen het greepje
 * sleept, zodat je met je vinger op de rest van de lijst gewoon kunt scrollen.
 */
export function useItemDrag(onDrop: (id: string, target: DropTarget) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const current = useRef<Drag | null>(null);
  const activeId = drag?.id ?? null;

  function update(next: Drag | null) {
    current.current = next;
    setDrag(next);
  }

  // Bij de boven- of onderrand schuift de pagina mee, zodat je ook naar een kopje buiten beeld kunt slepen.
  useEffect(() => {
    if (!activeId) return;
    let frame = 0;
    const step = () => {
      const d = current.current;
      if (d) {
        const speed = d.y < EDGE ? d.y - EDGE : d.y > window.innerHeight - EDGE ? d.y - (window.innerHeight - EDGE) : 0;
        if (speed !== 0) {
          window.scrollBy({ top: speed / 6, behavior: "instant" });
          update({ ...d, target: targetAt(d.x, d.y) });
        }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const cancel = (e: KeyboardEvent) => e.key === "Escape" && update(null);
    window.addEventListener("keydown", cancel);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", cancel);
    };
  }, [activeId]);

  const handleProps = (id: string) => ({
    // Anders begint de browser zelf te slepen of tekst te selecteren, en breekt dat het slepen van de post af.
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      update({ id, x: e.clientX, y: e.clientY, target: null });
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (current.current?.id !== id) return;
      update({ id, x: e.clientX, y: e.clientY, target: targetAt(e.clientX, e.clientY) });
    },
    onPointerUp: () => {
      const d = current.current;
      update(null);
      if (d?.id === id && d.target) onDrop(id, d.target);
    },
    onPointerCancel: () => update(null),
  });

  return { drag, handleProps };
}
