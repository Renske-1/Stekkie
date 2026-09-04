"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import { addBuildCost, updateBuildCost } from "./actions";

const CATEGORIEEN = [
  "Aannemer",
  "Keuken",
  "Badkamer",
  "Vloer",
  "Tuin",
  "Meubels",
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Datum</label>
        <input
          type="date"
          name="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          required
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Categorie</label>
        <select name="category" required className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm">
          {CATEGORIEEN.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Status</label>
        <select name="status" required className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm">
          <option value="betaald">Betaald</option>
          <option value="gepland">Gepland</option>
        </select>
      </div>
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Omschrijving</label>
        <input name="description" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Bedrag (€)</label>
        <input
          type="number"
          name="amount"
          step="0.01"
          min="0"
          required
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1 sm:col-span-3">
        <label className="text-xs text-muted">Bonnetje / factuur (optioneel)</label>
        <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
      </div>
      {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
      <button
        type="submit"
        disabled={uploading}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 sm:col-span-3 sm:w-fit"
      >
        {uploading ? "Bezig…" : "Toevoegen"}
      </button>
    </form>
  );
}

type BuildCost = {
  id: string;
  date: string;
  category: string;
  description: string | null;
  amount: number;
  status: string;
};

export function EditCostForm({ row }: { row: BuildCost }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      const formData = await withUploadedReceipt(e.currentTarget);
      await updateBuildCost(row.id, formData);
      router.push("/dashboard/kosten");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        name="description"
        defaultValue={row.description ?? ""}
        placeholder="Omschrijving"
        className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
      />
      <div className="flex gap-2">
        <input
          type="date"
          name="date"
          defaultValue={row.date}
          required
          className="w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
        <input
          type="number"
          name="amount"
          step="0.01"
          min="0"
          defaultValue={row.amount}
          required
          className="w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <select
        name="category"
        defaultValue={row.category}
        required
        className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
      >
        {CATEGORIEEN.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <select
        name="status"
        defaultValue={row.status}
        required
        className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
      >
        <option value="betaald">Betaald</option>
        <option value="gepland">Gepland</option>
      </select>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Nieuw bonnetje / factuur (optioneel, vervangt huidige)</label>
        <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={uploading}
          className="rounded-lg bg-[var(--huis-accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {uploading ? "Bezig…" : "Opslaan"}
        </button>
        <Link
          href="/dashboard/kosten"
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:bg-black/5"
        >
          Annuleren
        </Link>
      </div>
    </form>
  );
}
