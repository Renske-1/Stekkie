"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addBuildCost, updateBuildCost } from "./actions";
import { todayISO } from "@/lib/format";

const CATEGORIEEN = [
  "Aannemer",
  "Keuken",
  "Badkamer",
  "Vloer",
  "Tuin",
  "Meubels",
  "Meerwerk",
  "Aankoopkosten",
  "Vergunningen",
  "Overig",
];

async function withUploadedReceipt(form: HTMLFormElement) {
  const formData = new FormData(form);
  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const path = await uploadFile("documenten", "bonnetjes", receipt);
    formData.set("receipt_path", path);
  }
  formData.delete("receipt");
  return formData;
}

export function AddCostForm() {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploading(true);
    const form = e.currentTarget;
    try {
      const formData = await withUploadedReceipt(form);
      await addBuildCost(formData);
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe kostenpost" title="Nieuwe kostenpost">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Datum"
          type="date"
          name="date"
          defaultValue={todayISO()}
          required
        />
        <Select label="Categorie" name="category" required>
          {CATEGORIEEN.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select label="Status" name="status" required>
          <option value="betaald">Betaald</option>
          <option value="gepland">Gepland</option>
        </Select>
        <div className="sm:col-span-2">
          <Input label="Omschrijving" name="description" />
        </div>
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
        <Input
          label="Waarvan al betaald (€)"
          type="number"
          name="paid_amount"
          step="0.01"
          min="0"
          defaultValue={0}
          hint="Optioneel — laat op 0 als er nog niets betaald is."
        />
        <div className="flex flex-col gap-1 sm:col-span-3">
          <label className="text-xs text-muted">Bonnetje / factuur (optioneel)</label>
          <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={uploading} className="sm:col-span-3 sm:w-fit">
          {uploading ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}

type BuildCost = {
  id: string;
  date: string;
  category: string;
  description: string | null;
  amount: number;
  paid_amount: number;
  status: string;
};

export function EditCostForm({ row, onSaved }: { row: BuildCost; onSaved: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      const formData = await withUploadedReceipt(e.currentTarget);
      await updateBuildCost(row.id, formData);
      onSaved();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Omschrijving" name="description" defaultValue={row.description ?? ""} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Datum" type="date" name="date" defaultValue={row.date} required />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={row.amount} required />
        <Input
          label="Waarvan al betaald (€)"
          type="number"
          name="paid_amount"
          step="0.01"
          min="0"
          defaultValue={row.paid_amount}
        />
      </div>
      <Select label="Categorie" name="category" defaultValue={row.category} required>
        {CATEGORIEEN.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <Select label="Status" name="status" defaultValue={row.status} required>
        <option value="betaald">Betaald</option>
        <option value="gepland">Gepland</option>
      </Select>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Nieuw bonnetje / factuur (optioneel, vervangt huidige)</label>
        <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" disabled={uploading} className="w-fit">
        {uploading ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}
