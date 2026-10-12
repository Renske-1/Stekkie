"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import ReceiptPicker from "@/components/ui/ReceiptPicker";
import { addUnexpectedCost, updateUnexpectedCost } from "./actions";
import { CATEGORIEEN } from "./categories";
import { todayISO } from "@/lib/format";

async function formDataWithReceipt(form: HTMLFormElement, receipt: File | null) {
  const formData = new FormData(form);
  if (receipt) {
    formData.set("receipt_path", await uploadFile("documenten", "bonnetjes", receipt));
  }
  return formData;
}

export function AddUnexpectedCostForm() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [pickerKey, setPickerKey] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = e.currentTarget;
    try {
      await addUnexpectedCost(await formDataWithReceipt(form, receipt));
      form.reset();
      setReceipt(null);
      setPickerKey((k) => k + 1);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe onvoorziene kost" title="Nieuwe onvoorziene kost">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input label="Datum" type="date" name="date" defaultValue={todayISO()} required />
        <Select label="Categorie" name="category" required>
          {CATEGORIEEN.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <div className="sm:col-span-3">
          <Input label="Omschrijving" name="description" placeholder="Bijv. nieuwe accu bij de garage" />
        </div>
        <div className="sm:col-span-3">
          <ReceiptPicker key={pickerKey} onChange={setReceipt} />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-3 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}

export type UnexpectedCost = {
  id: string;
  date: string;
  category: string;
  description: string | null;
  amount: number;
  receipt_path: string | null;
};

export function EditUnexpectedCostForm({ row, onSaved }: { row: UnexpectedCost; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateUnexpectedCost(row.id, await formDataWithReceipt(e.currentTarget, receipt));
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Omschrijving" name="description" defaultValue={row.description ?? ""} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Datum" type="date" name="date" defaultValue={row.date} required />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={row.amount} required />
      </div>
      <Select label="Categorie" name="category" defaultValue={row.category} required>
        {CATEGORIEEN.includes(row.category) ? null : <option value={row.category}>{row.category}</option>}
        {CATEGORIEEN.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <ReceiptPicker
        label={row.receipt_path ? "Nieuw bewijs (vervangt het huidige)" : "Bewijs (bonnetje / factuur)"}
        onChange={setReceipt}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}
