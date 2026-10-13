"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_DOTS = 8;
const MIN_CODE_LENGTH = 4;

const KEYPAD: { digit: string; letters?: string }[] = [
  { digit: "1" },
  { digit: "2", letters: "ABC" },
  { digit: "3", letters: "DEF" },
  { digit: "4", letters: "GHI" },
  { digit: "5", letters: "JKL" },
  { digit: "6", letters: "MNO" },
  { digit: "7", letters: "PQRS" },
  { digit: "8", letters: "TUV" },
  { digit: "9", letters: "WXYZ" },
];

export type CodeVerifyResult = { ok: boolean; lockedForSeconds?: number };

/**
 * Cijfertoetsenblok (geen echt <input>-veld — dat roept op een telefoon het systeem-toetsenbord
 * op, precies het "dubbele toetsenbord"-probleem dat we willen vermijden). Gedeeld door
 * LockScreen en elke andere plek die dezelfde toegangscode wil laten invoeren.
 */
export default function CodeKeypad({
  onVerify,
  onSuccess,
  active = true,
}: {
  onVerify: (code: string) => Promise<CodeVerifyResult>;
  onSuccess: () => void;
  /** Fysiek-toetsenbord-luisteren uitzetten als de component niet zichtbaar is. */
  active?: boolean;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [lockedForSeconds, setLockedForSeconds] = useState(0);

  useEffect(() => {
    if (lockedForSeconds <= 0) return;
    const interval = setInterval(() => setLockedForSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, [lockedForSeconds]);

  const codeRef = useRef(code);
  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  const submit = useCallback(
    async (value: string) => {
      if (value.length < MIN_CODE_LENGTH || verifying || lockedForSeconds > 0) return;
      setError(null);
      setVerifying(true);
      try {
        const result = await onVerify(value);
        if (result.ok) {
          setCode("");
          setLockedForSeconds(0);
          onSuccess();
        } else {
          setShake(true);
          setTimeout(() => setShake(false), 400);
          setCode("");
          if (result.lockedForSeconds) {
            setLockedForSeconds(result.lockedForSeconds);
            setError(`Te veel foute pogingen. Probeer het over ${result.lockedForSeconds} seconden opnieuw.`);
          } else {
            setError("Onjuiste code.");
          }
        }
      } finally {
        setVerifying(false);
      }
    },
    [verifying, lockedForSeconds, onVerify, onSuccess],
  );

  useEffect(() => {
    if (!active) return;

    function onKeyDown(e: KeyboardEvent) {
      if (lockedForSeconds > 0 || verifying) return;
      if (/^[0-9]$/.test(e.key)) {
        setError(null);
        setCode((c) => c + e.key);
      } else if (e.key === "Backspace") {
        setCode((c) => c.slice(0, -1));
      } else if (e.key === "Enter") {
        submit(codeRef.current);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, lockedForSeconds, verifying, submit]);

  function appendDigit(digit: string) {
    if (lockedForSeconds > 0 || verifying) return;
    setError(null);
    setCode((c) => c + digit);
  }

  function backspace() {
    setCode((c) => c.slice(0, -1));
  }

  const dotCount = Math.min(code.length, MAX_DOTS);
  const canConfirm = code.length >= MIN_CODE_LENGTH && lockedForSeconds === 0 && !verifying;

  return (
    <div className="flex flex-col items-center select-none">
      <style>{`
        @keyframes lockscreen-shake {
          10%, 90% { transform: translateX(-1px); }
          20%, 80% { transform: translateX(2px); }
          30%, 50%, 70% { transform: translateX(-6px); }
          40%, 60% { transform: translateX(6px); }
        }
        .lockscreen-shake { animation: lockscreen-shake 0.4s; }
      `}</style>

      <div className={`flex h-5 items-center gap-4 ${shake ? "lockscreen-shake" : ""}`} role="img" aria-label={`${code.length} cijfers ingevoerd`}>
        {Array.from({ length: Math.max(dotCount, MIN_CODE_LENGTH) }).map((_, i) => (
          <span
            key={i}
            className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
              i < dotCount ? "scale-110 border-[var(--color-accent)] bg-[var(--color-accent)] shadow-[0_0_12px_var(--color-accent)]" : "border-white/35 bg-transparent"
            }`}
          />
        ))}
      </div>

      <div className="mt-4 flex h-7 items-center justify-center" aria-live="polite">
        {error && <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs text-red-200">{error}</span>}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-x-5 gap-y-4">
        {KEYPAD.map(({ digit, letters }) => (
          <button
            key={digit}
            type="button"
            onClick={() => appendDigit(digit)}
            disabled={lockedForSeconds > 0 || verifying}
            className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm transition hover:bg-white/[0.13] active:scale-95 active:bg-white/20 disabled:opacity-40"
          >
            <span className="text-[28px] leading-none font-light tabular-nums">{digit}</span>
            {letters && <span className="mt-1 text-[8px] tracking-[0.18em] text-white/45">{letters}</span>}
          </button>
        ))}

        {canConfirm ? (
          <button
            type="button"
            onClick={() => submit(code)}
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-gradient-to-b from-[var(--color-accent)] to-[var(--color-accent-dark)] shadow-lg shadow-black/30 transition hover:brightness-110 active:scale-95"
            aria-label="Bevestigen"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>
        ) : (
          <span className="h-[72px] w-[72px]" />
        )}

        <button
          type="button"
          onClick={() => appendDigit("0")}
          disabled={lockedForSeconds > 0 || verifying}
          className="flex h-[72px] w-[72px] items-center justify-center rounded-full border border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm transition hover:bg-white/[0.13] active:scale-95 active:bg-white/20 disabled:opacity-40"
        >
          <span className="text-[28px] leading-none font-light tabular-nums">0</span>
        </button>

        <button
          type="button"
          onClick={backspace}
          disabled={code.length === 0}
          className="flex h-[72px] w-[72px] items-center justify-center rounded-full text-white/80 transition hover:text-white active:scale-95 disabled:opacity-25"
          aria-label="Verwijderen"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 5H8l-6 7 6 7h13a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" />
            <path d="M12 9.5l5 5M17 9.5l-5 5" />
          </svg>
        </button>
      </div>

      {lockedForSeconds > 0 && <p className="mt-4 text-xs text-white/50">Wacht nog {lockedForSeconds}s</p>}
    </div>
  );
}
