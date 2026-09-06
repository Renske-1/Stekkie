"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addGift } from "./actions";

export default function AddGiftForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe schenking" title="Nieuwe schenking">
      <form
        action={addGift}
        onSubmit={() => setOpen(false)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
      >
        <Input
          label="Datum"
          type="date"
          name="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
        />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Select label="Status" name="status" required>
          <option value="open">Open</option>
          <option value="ontvangen">Ontvangen</option>
        </Select>
        <Input label="Geregeld door" name="arranged_by" />
        <Button type="submit" className="sm:col-span-4 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
