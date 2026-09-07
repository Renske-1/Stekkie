"use client";

import { useState } from "react";
import Link from "next/link";
import { dismissWelcome } from "@/app/dashboard/actions";

export default function WelcomeBanner() {
  const [dismissing, setDismissing] = useState(false);
  const [hidden, setHidden] = useState(false);

  async function handleDismiss() {
    setDismissing(true);
    setHidden(true);
    try {
      await dismissWelcome();
    } catch {
      setHidden(false);
    } finally {
      setDismissing(false);
    }
  }

  if (hidden) return null;

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-foreground">Welkom bij Mijn huisje!</h2>
          <p className="mt-1 text-sm text-muted">
            Begin bij <Link href="/dashboard/budget" className="underline hover:text-[var(--huis-accent)]">Vast budget</Link>{" "}
            om je inkomsten en vaste lasten in te vullen — dat is de basis voor alle cijfers hier op
            Overzicht. Gebruik je een pagina niet? Verberg &apos;m via{" "}
            <Link href="/dashboard/beheer" className="underline hover:text-[var(--huis-accent)]">Beheer</Link>.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          disabled={dismissing}
          aria-label="Sluiten"
          className="shrink-0 rounded-lg p-1 text-muted hover:bg-black/5 disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
