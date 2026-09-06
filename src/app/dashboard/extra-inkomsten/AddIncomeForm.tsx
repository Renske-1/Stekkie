"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addIncome } from "./actions";

export default function AddIncomeForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Inkomsten invullen" title="Inkomsten invullen">
      <form
        action={addIncome}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
      >
        <Input
          label="Week van"
          type="date"
          name="week_start"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Input label="Uren (optioneel)" type="number" name="hours" step="0.25" min="0" />
        <Input label="Notitie (optioneel)" name="note" />
        <Button type="submit" className="sm:col-span-4 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
