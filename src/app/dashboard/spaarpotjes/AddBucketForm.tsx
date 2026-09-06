"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { addBucket } from "./actions";

export default function AddBucketForm() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl bg-surface px-5 py-3 text-sm text-muted shadow-sm hover:text-[var(--huis-accent)]"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
        Nieuw spaarpotje
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">Nieuw spaarpotje</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Sluiten"
          className="rounded-lg p-1 text-muted hover:bg-black/5"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <form
        action={addBucket}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
      >
        <Input label="Naam" name="name" required />
        <Input label="Doelbedrag (optioneel)" type="number" name="target_amount" step="0.01" min="0" />
        <Input label="Notitie (optioneel)" name="note" />
        <Button type="submit" className="sm:col-span-3 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </div>
  );
}
