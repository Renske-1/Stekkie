"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Reminder } from "@/lib/notifications";
import { updateTaskStatus } from "@/app/dashboard/planning/actions";
import { markMaintenanceDoneToday } from "@/app/dashboard/onderhoud/actions";
import { useToast } from "@/components/ToastProvider";

const DROPDOWN_WIDTH = 256;
const MARGIN = 16;

export default function NotificationBell({ reminders }: { reminders: Reminder[] }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [markingId, setMarkingId] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const visibleReminders = reminders.filter((r) => !dismissed.has(r.id));

  async function markDone(r: Reminder, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!r.kind || !r.entityId) return;
    setMarkingId(r.id);
    try {
      if (r.kind === "planning") await updateTaskStatus(r.entityId, "klaar");
      else if (r.kind === "onderhoud") await markMaintenanceDoneToday(r.entityId);
      setDismissed((prev) => new Set(prev).add(r.id));
      showToast("Gemarkeerd als gereed.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Gereed melden mislukt."), "error");
    } finally {
      setMarkingId(null);
    }
  }

  function updatePosition() {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const maxLeft = window.innerWidth - DROPDOWN_WIDTH - MARGIN;
    const left = Math.max(MARGIN, Math.min(rect.right - DROPDOWN_WIDTH, maxLeft));
    setPosition({ top: rect.bottom + 8, left });
  }

  function toggle() {
    if (!open) updatePosition();
    setOpen((o) => !o);
  }

  useEffect(() => {
    if (!open) return;

    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onViewportChange() {
      updatePosition();
    }

    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label="Herinneringen"
        className="relative flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"
          />
          <path strokeLinecap="round" d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {visibleReminders.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--huis-accent)] text-[10px] font-semibold text-white">
            {visibleReminders.length}
          </span>
        )}
      </button>

      {open &&
        position &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{ top: `${position.top}px`, left: `${position.left}px`, width: `${DROPDOWN_WIDTH}px` }}
            className="fixed z-50 rounded-2xl bg-surface-solid p-2 text-foreground shadow-xl"
          >
            {visibleReminders.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted">Geen herinneringen.</p>
            ) : (
              visibleReminders.map((r) => (
                <Link
                  key={r.id}
                  href={r.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-black/5"
                >
                  <span className="min-w-0 flex-1">{r.message}</span>
                  {r.kind && (
                    <button
                      type="button"
                      onClick={(e) => markDone(r, e)}
                      disabled={markingId === r.id}
                      className="shrink-0 text-xs text-muted hover:text-[var(--huis-accent)] disabled:opacity-60"
                    >
                      {markingId === r.id ? "Bezig…" : "Gereed"}
                    </button>
                  )}
                </Link>
              ))
            )}
            <Link
              href="/dashboard/meldingen"
              onClick={() => setOpen(false)}
              className="mt-1 block rounded-lg border-t border-border px-2 pt-2 pb-1 text-center text-xs text-muted hover:text-[var(--huis-accent)]"
            >
              Alle meldingen bekijken
            </Link>
          </div>,
          document.body,
        )}
    </>
  );
}
