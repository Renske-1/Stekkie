"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addTask } from "./actions";

const STATUSSEN = [
  { value: "gepland", label: "Gepland" },
  { value: "bezig", label: "Bezig" },
  { value: "klaar", label: "Klaar" },
];

export default function AddTaskForm() {
  const [open, setOpen] = useState(false);

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe klus" title="Nieuwe klus">
      <form action={addTask} onSubmit={() => setOpen(false)} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input label="Naam" name="name" required />
        <Input label="Vakman / bedrijf" name="contractor" />
        <Select label="Status" name="status" required defaultValue="gepland">
          {STATUSSEN.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Input label="Startdatum" type="date" name="start_date" />
        <Input label="Einddatum" type="date" name="end_date" />
        <Input label="Notities" name="notes" />
        <Button type="submit" className="sm:col-span-3 sm:w-fit">
          Toevoegen
        </Button>
      </form>
    </AddCard>
  );
}
