"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addSavingsGoal } from "./actions";

export default function AddSavingsGoalForm() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addSavingsGoal(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe maand" title="Nieuwe maand">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <Input label="Maand" type="month" name="month" required />
        <Input label="Doel per maand (€)" type="number" name="monthly_goal" step="0.01" min="0" required />
        <div className="sm:col-span-2">
          <Input
            label="Beginsaldo (alleen invullen bij de allereerste maand)"
            type="number"
            name="start_balance"
            step="0.01"
          />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-4 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
