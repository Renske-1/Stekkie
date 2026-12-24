"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addContractor } from "./actions";

export default function AddContractorForm() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addContractor(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw contact" title="Nieuw contact">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Naam" name="name" required />
        <Input label="Vakgebied" name="trade" list="vakgebieden" placeholder="Loodgieter" />
        <Input label="Telefoonnummer" name="phone" type="tel" />
        <Input label="E-mailadres" name="email" type="email" />
        <div className="sm:col-span-2">
          <Input label="Notitie" name="note" placeholder="Bv. snel en netjes geholpen bij de badkamer" />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
