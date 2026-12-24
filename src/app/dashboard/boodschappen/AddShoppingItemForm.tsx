"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addShoppingItem } from "./actions";

export default function AddShoppingItemForm({ list = "bouwmarkt" }: { list?: "bouwmarkt" | "boodschappen" }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addShoppingItem(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label={list === "boodschappen" ? "Op het lijstje zetten" : "Nieuwe boodschap"} title={list === "boodschappen" ? "Op het lijstje zetten" : "Nieuwe boodschap"}>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
        <input type="hidden" name="list" value={list} />
        <div className="sm:col-span-2">
          <Input label="Wat moet je hebben?" name="name" placeholder={list === "boodschappen" ? "Melk" : "Schroeven 4x40mm"} required />
        </div>
        <Input label="Notitie (optioneel)" name="note" placeholder={list === "boodschappen" ? "2 pakken, halfvol" : "2 dozen, voor de schutting"} />
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-3 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
