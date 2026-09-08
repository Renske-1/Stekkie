"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addSavingsGoal } from "./actions";

export default function AddSavingsGoalForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe maand" title="Nieuwe maand">
      <form
        action={addSavingsGoal}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
      >
        <Input label="Maand" type="month" name="month" required />
        <Input label="Doel per maand (€)" type="number" name="monthly_goal" step="0.01" min="0" required />
        <div className="sm:col-span-2">
          <Input
            label="Beginsaldo (alleen invullen bij de allereerste maand)"
            type="number"
            name="start_balance"
            step="0.01"
          />
        </div>
        <Button type="submit" className="sm:col-span-4 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
