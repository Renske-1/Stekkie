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

      <div className={`flex h-4 items-center gap-4 ${shake ? "lockscreen-shake" : ""}`}>
        {Array.from({ length: Math.max(dotCount, MIN_CODE_LENGTH) }).map((_, i) => (
          <span
            key={i}
            className={`h-3 w-3 rounded-full border border-white/70 ${i < dotCount ? "bg-white" : "bg-transparent"}`}
          />
        ))}
      </div>

      <div className="mt-4 h-4 text-xs text-red-400">{error}</div>

      <div className="mt-6 grid grid-cols-3 gap-x-6 gap-y-3">
        {KEYPAD.map(({ digit, letters }) => (
          <button
            key={digit}
            type="button"
            onClick={() => appendDigit(digit)}
            disabled={lockedForSeconds > 0 || verifying}
            className="flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full bg-white/10 transition active:bg-white/25 disabled:opacity-40"
          >
            <span className="text-[26px] leading-none font-light">{digit}</span>
            {letters && <span className="mt-1 text-[9px] tracking-[0.15em] text-gray-300">{letters}</span>}
          </button>
        ))}

        {canConfirm ? (
          <button
            type="button"
            onClick={() => submit(code)}
            className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[var(--huis-groen)] transition active:opacity-80"
            aria-label="Bevestigen"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>
        ) : (
          <span className="h-[68px] w-[68px]" />
        )}

        <button
          type="button"
          onClick={() => appendDigit("0")}
          disabled={lockedForSeconds > 0 || verifying}
          className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white/10 transition active:bg-white/25 disabled:opacity-40"
        >
          <span className="text-[26px] leading-none font-light">0</span>
        </button>

        <button
          type="button"
          onClick={backspace}
          disabled={code.length === 0}
          className="flex h-[68px] w-[68px] items-center justify-center rounded-full text-white transition active:bg-white/10 disabled:opacity-30"
          aria-label="Verwijderen"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 5H8l-6 7 6 7h13a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" />
            <path d="M12 9.5l5 5M17 9.5l-5 5" />
          </svg>
        </button>
      </div>

      {lockedForSeconds > 0 && <p className="mt-4 text-xs text-gray-400">Wacht nog {lockedForSeconds}s</p>}
    </div>
  );
}
