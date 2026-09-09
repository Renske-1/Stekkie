"use client";

import { useEffect, useRef } from "react";
import { verifyLockCode } from "@/app/dashboard/lockActions";
import CodeKeypad from "@/components/ui/CodeKeypad";

/** Donker gestylde dialoog met hetzelfde toegangscode-toetsenblok als het vergrendelscherm — voor
 * het extra beveiligen van losse, gevoelige acties (bv. een document openen). */
export default function CodeUnlockDialog({
  open,
  onClose,
  onUnlocked,
  message = "Voer je toegangscode in om door te gaan.",
}: {
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  message?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-full max-w-xs rounded-2xl bg-black p-6 text-white shadow-xl backdrop:bg-black/60"
    >
      <div className="flex flex-col items-center">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-3 opacity-80" aria-hidden="true">
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <p className="max-w-[220px] text-center text-sm">{message}</p>
        <div className="mt-4">
          {open && <CodeKeypad onVerify={verifyLockCode} onSuccess={onUnlocked} active={open} />}
        </div>
        <button type="button" onClick={onClose} className="mt-2 text-xs text-gray-400 hover:text-white">
          Annuleren
        </button>
      </div>
    </dialog>
  );
}
