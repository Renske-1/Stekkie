"use client";

import { useEffect } from "react";
import { reportClientError } from "@/app/actions/errors";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Fouten van de server hebben een digest en zijn daar al gelogd; alleen browserfouten melden we hier.
    if (!error.digest) void reportClientError(error.message, window.location.pathname);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Er ging iets mis</h1>
      <p className="text-sm text-muted">Probeer het nog eens. Blijft het misgaan, laat het ons dan even weten.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        Opnieuw proberen
      </button>
    </div>
  );
}
