"use client";

import { useEffect, useRef, useState } from "react";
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
    <div className="fixed inset-0 z-[100] flex flex-col items-center bg-black pt-[max(4rem,12vh)] text-white">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 opacity-80" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </svg>

      <p className="text-[15px] font-medium">Voer toegangscode in</p>

      <div className="mt-6">
        <CodeKeypad
          onVerify={verifyLockCode}
          onSuccess={() => {
            lastActivityRef.current = Date.now();
            setLocked(false);
          }}
        />
      </div>
    </div>
  );
}
