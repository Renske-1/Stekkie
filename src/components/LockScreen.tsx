"use client";

import { useEffect, useRef, useState } from "react";
import { verifyLockCode } from "@/app/dashboard/lockActions";

const IDLE_LIMIT_MS = 10 * 60 * 1000;
const WARNING_BEFORE_MS = 30 * 1000;
const CHECK_INTERVAL_MS = 5 * 1000;
const ACTIVITY_EVENTS = ["mousemove", "keydown", "click", "scroll", "touchstart", "focusin"] as const;

export default function LockScreen({ hasLockCode }: { hasLockCode: boolean }) {
  const lastActivityRef = useRef(0);
  const [locked, setLocked] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [lockedForSeconds, setLockedForSeconds] = useState(0);

  useEffect(() => {
    if (!hasLockCode) return;

    function markActive() {
      lastActivityRef.current = Date.now();
      setShowWarning(false);
    }
    markActive();

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, markActive, { passive: true });
    }

    const interval = setInterval(() => {
      const idleFor = Date.now() - lastActivityRef.current;
      if (idleFor >= IDLE_LIMIT_MS) {
        setLocked(true);
        setShowWarning(false);
      } else if (idleFor >= IDLE_LIMIT_MS - WARNING_BEFORE_MS) {
        setShowWarning(true);
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, markActive);
      }
      clearInterval(interval);
    };
  }, [hasLockCode]);

  // Telt de wachttijd na te veel foute pogingen af, zodat de knop vanzelf weer beschikbaar komt.
  useEffect(() => {
    if (lockedForSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockedForSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [lockedForSeconds]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setVerifying(true);
    try {
      const result = await verifyLockCode(code);
      if (result.ok) {
        lastActivityRef.current = Date.now();
        setLocked(false);
        setCode("");
        setLockedForSeconds(0);
      } else if (result.lockedForSeconds) {
        setLockedForSeconds(result.lockedForSeconds);
        setError(`Te veel foute pogingen. Probeer het over ${result.lockedForSeconds} seconden opnieuw.`);
      } else {
        setError("Onjuiste code.");
      }
    } finally {
      setVerifying(false);
    }
  }

  if (!hasLockCode) return null;

  if (!locked) {
    if (!showWarning) return null;
    return (
      <div className="fixed bottom-4 right-4 z-[100] max-w-xs rounded-lg bg-[var(--color-fg)] px-4 py-3 text-sm text-[var(--color-bg)] shadow-xl">
        Je wordt zo vergrendeld wegens inactiviteit. Beweeg je muis of typ iets om dat te voorkomen.
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--color-bg)]">
      <div className="w-full max-w-xs rounded-xl bg-surface p-6 text-center shadow-xl">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mx-auto mb-3 text-muted"
          aria-hidden="true"
        >
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <h2 className="text-sm font-medium text-foreground">Vergrendeld</h2>
        <p className="mt-1 mb-4 text-xs text-muted">Vul je toegangscode in om verder te gaan.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            disabled={lockedForSeconds > 0}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-center text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)] disabled:opacity-60"
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <button
            type="submit"
            disabled={verifying || !code || lockedForSeconds > 0}
            className="rounded-lg bg-gradient-to-b from-accent to-accent-dark px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {lockedForSeconds > 0 ? `Wacht ${lockedForSeconds}s` : verifying ? "Bezig…" : "Ontgrendelen"}
          </button>
        </form>
      </div>
    </div>
  );
}
