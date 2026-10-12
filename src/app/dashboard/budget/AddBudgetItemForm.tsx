"use client";

import { useState } from "react";
import { FREQUENTIE_LABEL, type BudgetSectionRow } from "@/lib/budget";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addBudgetItem } from "./actions";

export default function AddBudgetItemForm({ sections }: { sections: BudgetSectionRow[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sections.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
        Voeg eerst een hoofdpost toe om hier een post aan te kunnen toevoegen.
      </p>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addBudgetItem(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe post toevoegen" title="Nieuwe post toevoegen">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Select label="Hoofdpost" name="section_id" required>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Input label="Naam" name="name" required />
        </div>
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Select label="Frequentie" name="frequency" defaultValue="maand" required>
          {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-muted sm:col-span-4">
          <input type="checkbox" name="is_estimate" className="h-4 w-4" />
          Dit bedrag is nog een schatting (telt dan nog niet mee)
        </label>
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
