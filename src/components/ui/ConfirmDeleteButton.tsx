"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";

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
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} aria-label={ariaLabel} className={className}>
        {label}
      </button>
    );
  }

  async function handleConfirm() {
    setPending(true);
    try {
      await action(new FormData());
      showToast("Verwijderd.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Verwijderen mislukt."), "error");
    } finally {
      setPending(false);
      setConfirming(false);
    }
  }

  return (
    <span className={`inline-flex items-center gap-2 text-xs whitespace-nowrap ${formClassName ?? ""}`}>
      <span className="text-muted">{confirmText}</span>
      <button type="button" onClick={handleConfirm} disabled={pending} className="font-medium text-danger hover:underline disabled:opacity-60">
        {pending ? "Bezig…" : "Ja, verwijderen"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="text-muted hover:underline">
        Annuleren
      </button>
    </span>
  );
}
