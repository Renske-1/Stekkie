"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addBucket } from "./actions";

export default function AddBucketForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw spaarpotje" title="Nieuw spaarpotje">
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
    </AddCard>
  );
}
