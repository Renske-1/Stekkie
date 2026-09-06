"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addMaintenanceTask } from "./actions";

export default function AddMaintenanceForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw onderhoud" title="Nieuw onderhoud">
      <form
        action={addMaintenanceTask}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
      >
        <div className="sm:col-span-2">
          <Input label="Naam" name="name" placeholder="bv. CV-ketel onderhoud" required />
        </div>
        <Input label="Elke ... maanden" type="number" name="frequency_months" min="1" defaultValue={12} required />
        <Input label="Laatst gedaan (optioneel)" type="date" name="last_done" />
        <div className="sm:col-span-4">
          <Input label="Notitie (optioneel)" name="note" />
        </div>
        <Button type="submit" className="sm:col-span-4 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
