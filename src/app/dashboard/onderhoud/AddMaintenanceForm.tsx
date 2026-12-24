"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addMaintenanceTask } from "./actions";

export default function AddMaintenanceForm() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addMaintenanceTask(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw onderhoud" title="Nieuw onderhoud">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <div className="sm:col-span-2">
          <Input label="Naam" name="name" placeholder="bv. CV-ketel onderhoud" required />
        </div>
        <Input label="Elke ... maanden" type="number" name="frequency_months" min="1" defaultValue={12} required />
        <Input label="Laatst gedaan (optioneel)" type="date" name="last_done" />
        <div className="sm:col-span-4">
          <Input label="Notitie (optioneel)" name="note" />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-4 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
