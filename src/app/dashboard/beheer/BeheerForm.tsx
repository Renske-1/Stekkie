"use client";

import { useState } from "react";
import type { NavLink } from "@/lib/navigation";
import { setPageHidden } from "./actions";

export default function BeheerForm({ links, hiddenPages }: { links: NavLink[]; hiddenPages: string[] }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set(hiddenPages));
  const [savingKey, setSavingKey] = useState<string | null>(null);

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

  return (
    <div className="rounded-xl bg-surface shadow-sm">
      <ul className="divide-y divide-border">
        {links.map((link) => {
          const isHidden = hidden.has(link.key);
          return (
            <li key={link.key} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-sm text-foreground">{link.label}</span>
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
      </ul>
    </div>
  );
}
