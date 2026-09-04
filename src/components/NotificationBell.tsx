"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Reminder } from "@/lib/notifications";

export default function NotificationBell({ reminders }: { reminders: Reminder[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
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
        {reminders.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--huis-accent)] text-[10px] font-semibold text-white">
            {reminders.length}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed top-14 right-4 z-50 w-64 max-w-[calc(100vw-2rem)] rounded-lg bg-surface p-2 text-foreground shadow-xl md:absolute md:top-full md:left-0 md:right-auto md:mt-2 md:w-64 md:max-w-none">
          {reminders.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted">Geen herinneringen.</p>
          ) : (
            reminders.map((r) => (
              <Link
                key={r.id}
                href={r.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-2 py-2 text-sm hover:bg-black/5"
              >
                {r.message}
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
