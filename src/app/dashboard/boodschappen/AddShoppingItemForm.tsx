"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addShoppingItem } from "./actions";

export default function AddShoppingItemForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe boodschap" title="Nieuwe boodschap">
      <form
        action={addShoppingItem}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
      >
        <div className="sm:col-span-2">
          <Input label="Wat moet je hebben?" name="name" placeholder="Schroeven 4x40mm" required />
        </div>
        <Input label="Notitie (optioneel)" name="note" placeholder="2 dozen, voor de schutting" />
        <Button type="submit" className="sm:col-span-3 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
