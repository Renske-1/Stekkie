"use client";

import { useEffect, useRef } from "react";

export default function EditDialog({
  open,
  onClose,
  title,
  top = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Op de telefoon bovenaan in plaats van in het midden, zodat het toetsenbord er niet overheen valt. */
  top?: boolean;
  children: React.ReactNode;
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
      className={`m-auto ${top ? "max-md:mt-3 max-md:w-[calc(100%-1.5rem)]" : ""} w-full max-w-lg rounded-2xl bg-surface-solid p-5 text-foreground shadow-xl backdrop:bg-black/40`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Sluiten"
          className="rounded-lg p-1 text-muted hover:bg-black/5"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {children}
    </dialog>
  );
}
