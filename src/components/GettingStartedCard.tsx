"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { GettingStartedStep } from "@/lib/gettingStarted";

const DISMISS_KEY = "stekkie-aan-de-slag-weg";

/**
 * "Aan de slag": de eerste stappen met een vinkje bij wat al klaar is. Verdwijnt vanzelf als alles klaar is. Met het
 * kruisje verberg je hem op dit apparaat (de oude welkomstmelding telt niet meer mee).
 */
export default function GettingStartedCard({ steps, compact = false }: { steps: GettingStartedStep[]; /** Dichtgeklapt, met de stappen achter een tik. */ compact?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(!compact);
  const done = steps.filter((s) => s.done).length;

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(DISMISS_KEY) === "1") setHidden(true);
    } catch {
      // Genegeerd: bijv. privénavigatie zonder toegang tot localStorage.
    }
  }, []);

  function handleDismiss() {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Genegeerd.
    }
  }

  if (hidden) return null;

  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="aan-de-slag">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="aan-de-slag" className="text-sm font-medium text-foreground">
            Aan de slag met Stekkie
          </h2>
          <p className="mt-1 text-xs text-muted">
            {done} van {steps.length} stappen gedaan.
            {!open && (
              <button type="button" onClick={() => setOpen(true)} className="ml-1 text-[var(--huis-accent)] underline">
                Bekijk de stappen
              </button>
            )}
          </p>
          {open && <p className="mt-1 text-xs text-muted">
            Gebruik je een pagina niet? Verberg die via{" "}
            <Link href="/dashboard/beheer/onderdelen" className="underline hover:text-[var(--huis-accent)]">
              Instellingen
            </Link>
            .
          </p>}
        </div>
        <button type="button" onClick={handleDismiss} aria-label="Sluiten" className="shrink-0 rounded-lg p-1 text-muted hover:bg-black/5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {open && <ul className="mt-3 divide-y divide-border">
        {steps.map((step) => (
          <li key={step.key}>
            <Link href={step.href} className="flex items-center gap-3 py-2.5 text-sm hover:opacity-90">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${step.done ? "border-transparent bg-accent text-white" : "border-border text-transparent"}`}
                role="img"
                aria-label={step.done ? "Gedaan" : "Nog te doen"}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-medium ${step.done ? "text-muted line-through" : "text-foreground"}`}>{step.title}</span>
                {!step.done && <span className="block text-xs text-muted">{step.text}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>}
    </section>
  );
}
