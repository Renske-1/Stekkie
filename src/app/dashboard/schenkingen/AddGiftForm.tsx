"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addGift } from "./actions";
import { todayISO } from "@/lib/format";

export default function AddGiftForm() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addGift(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe schenking" title="Nieuwe schenking">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <Input
          label="Datum"
          type="date"
          name="date"
          defaultValue={todayISO()}
          required
        />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Select label="Status" name="status" required>
          <option value="open">Open</option>
          <option value="ontvangen">Ontvangen</option>
        </Select>
        <Input label="Geregeld door" name="arranged_by" />
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-4 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
