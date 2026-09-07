"use client";

import { useState } from "react";

type FormAction = (formData: FormData) => void | Promise<void>;

export default function ConfirmDeleteButton({
  action,
  label = "Verwijderen",
  ariaLabel,
  confirmText = "Weet je het zeker?",
  className = "text-xs text-muted hover:text-danger",
  formClassName,
}: {
  action: FormAction;
  label?: string;
  ariaLabel?: string;
  confirmText?: string;
  className?: string;
  formClassName?: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} aria-label={ariaLabel} className={className}>
        {label}
      </button>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 text-xs whitespace-nowrap ${formClassName ?? ""}`}>
      <span className="text-muted">{confirmText}</span>
      <form action={action}>
        <button type="submit" className="font-medium text-danger hover:underline">
          Ja, verwijderen
        </button>
      </form>
      <button type="button" onClick={() => setConfirming(false)} className="text-muted hover:underline">
        Annuleren
      </button>
    </span>
  );
}
