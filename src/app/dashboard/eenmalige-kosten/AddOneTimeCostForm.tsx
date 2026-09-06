"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addOneTimeCost } from "./actions";

export default function AddOneTimeCostForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe post" title="Nieuwe post">
      <form
        action={addOneTimeCost}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
      >
        <div className="sm:col-span-2">
          <Input label="Omschrijving" name="description" required />
        </div>
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Select label="Status" name="status" required>
          <option value="open">Open</option>
          <option value="betaald">Betaald</option>
        </Select>
        <div className="sm:col-span-3">
          <Input label="Betaald door" name="paid_by" />
        </div>
        <Button type="submit" className="sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
