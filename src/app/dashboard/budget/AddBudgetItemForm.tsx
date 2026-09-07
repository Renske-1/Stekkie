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

  if (sections.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
        Voeg eerst een hoofdpost toe om hier een post aan te kunnen toevoegen.
      </p>
    );
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe post toevoegen" title="Nieuwe post toevoegen">
      <form
        action={addBudgetItem}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4"
      >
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
        <Select label="Frequentie" name="frequency" required>
          {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-muted sm:col-span-4">
          <input type="checkbox" name="is_estimate" defaultChecked className="h-4 w-4" />
          Dit bedrag is nog een schatting
        </label>
        <Button type="submit" className="sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
