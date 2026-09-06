"use client";

import { useState } from "react";
import { BUDGET_SECTIONS, BUDGET_SECTION_LABEL, FREQUENTIE_LABEL } from "@/lib/budget";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { addBudgetItem } from "./actions";

export default function AddBudgetItemForm() {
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
        Nieuwe post toevoegen
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">Nieuwe post toevoegen</h2>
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
        action={addBudgetItem}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4"
      >
        <Select label="Categorie" name="section" required>
          {BUDGET_SECTIONS.map((s) => (
            <option key={s} value={s}>
              {BUDGET_SECTION_LABEL[s]}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Input label="Naam" name="name" required />
        </div>
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Select label="Frequentie" name="frequency" required>
          {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Button type="submit" className="sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </div>
  );
}
