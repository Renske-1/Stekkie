"use client";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Je bent offline</h1>
      <p className="text-sm text-muted">
        Deze pagina heeft internet nodig. Controleer je verbinding en probeer het opnieuw.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        Probeer opnieuw
      </button>
    </div>
  );
}
