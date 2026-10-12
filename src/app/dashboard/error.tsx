"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportClientError } from "@/app/actions/errors";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (!error.digest) void reportClientError(error.message, window.location.pathname);
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl bg-surface p-6 shadow-sm">
      <h1 className="text-lg font-semibold text-[var(--huis-donker)]">Deze pagina kon niet geladen worden</h1>
      <p className="text-sm text-muted">Dit ligt niet aan jou. Probeer het nog eens, of ga terug naar Overzicht.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          Opnieuw proberen
        </button>
        <Link href="/dashboard" className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-black/5">
          Naar Overzicht
        </Link>
      </div>
    </div>
  );
}
