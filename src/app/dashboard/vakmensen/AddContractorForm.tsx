"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addContractor } from "./actions";

export default function AddContractorForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw contact" title="Nieuw contact">
      <form
        action={addContractor}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <Input label="Naam" name="name" required />
        <Input label="Vakgebied" name="trade" list="vakgebieden" placeholder="Loodgieter" />
        <Input label="Telefoonnummer" name="phone" type="tel" />
        <Input label="E-mailadres" name="email" type="email" />
        <div className="sm:col-span-2">
          <Input label="Notitie" name="note" placeholder="Bv. snel en netjes geholpen bij de badkamer" />
        </div>
        <Button type="submit" className="sm:col-span-2 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
