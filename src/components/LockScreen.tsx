"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { logout } from "@/app/actions/auth";
import { verifyLockCode } from "@/app/dashboard/lockActions";
import CodeKeypad from "@/components/ui/CodeKeypad";

const IDLE_LIMIT_MS = 10 * 60 * 1000;
const WARNING_BEFORE_MS = 30 * 1000;
const CHECK_INTERVAL_MS = 5 * 1000;
const ACTIVITY_EVENTS = ["mousemove", "keydown", "click", "scroll", "touchstart", "focusin"] as const;

export default function LockScreen({ hasLockCode }: { hasLockCode: boolean }) {
  const lastActivityRef = useRef(0);
  const [locked, setLocked] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stekkie is vergrendeld"
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#12160f]/92 text-white backdrop-blur-2xl"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--color-accent), transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-[-10%] h-[420px] w-[420px] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--color-nav-gold), transparent 70%)" }}
      />

      <div className="relative mx-auto flex min-h-full w-full max-w-sm flex-col items-center justify-center px-6 py-10">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-9 w-auto rounded-lg" />

        <span className="mt-8 flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] shadow-lg shadow-black/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
        </span>

        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Stekkie is vergrendeld</h2>
        <p className="mt-1 text-sm text-white/60">Voer je toegangscode in om verder te gaan.</p>

        <div className="mt-8">
          <CodeKeypad
            onVerify={verifyLockCode}
            onSuccess={() => {
              lastActivityRef.current = Date.now();
              setLocked(false);
            }}
          />
        </div>

        <form action={logout} className="mt-8">
          <button type="submit" className="rounded-full px-4 py-2 text-sm text-white/55 transition hover:bg-white/10 hover:text-white">
            Uitloggen
          </button>
        </form>
      </div>
    </div>
  );
}
