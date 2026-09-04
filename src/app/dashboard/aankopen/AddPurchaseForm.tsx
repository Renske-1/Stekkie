"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import { addPurchase } from "./actions";

const CATEGORIEEN = ["Algemeen", "Electronica", "Meubilair", "Accessoires", "Tuin", "Meerwerk"];
const VERDIEPINGEN = ["Begane grond", "Tweede verdieping", "Zolder", "Tuin", "Algemeen"];

type PlanningTask = { id: string; name: string };

export default function AddPurchaseForm({ planningTasks }: { planningTasks: PlanningTask[] }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const receipt = formData.get("receipt");
      if (receipt instanceof File && receipt.size > 0) {
        const path = await uploadFile("documenten", "aankopen", receipt);
        formData.set("receipt_path", path);
      }
      formData.delete("receipt");
      await addPurchase(formData);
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
        <label className="text-xs text-muted">Verdieping</label>
        <input
          list="verdiepingen"
          name="floor"
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
        <datalist id="verdiepingen">
          {VERDIEPINGEN.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Kamer</label>
        <input name="room" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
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
      <div className="flex flex-col gap-1 sm:col-span-3">
        <label className="text-xs text-muted">Wat</label>
        <input name="item" required className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Bedrag nu (€)</label>
        <input
          type="number"
          name="amount_now"
          step="0.01"
          min="0"
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Bedrag later (€)</label>
        <input
          type="number"
          name="amount_later"
          step="0.01"
          min="0"
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Gekoppelde klus (optioneel)</label>
        <select
          name="planning_task_id"
          defaultValue=""
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        >
          <option value="">Geen</option>
          {planningTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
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
