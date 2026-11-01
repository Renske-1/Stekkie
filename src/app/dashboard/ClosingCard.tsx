"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { actionErrorMessage } from "@/lib/clientErrors";
import { formatCurrency } from "@/lib/format";
import type { Closing } from "@/lib/closingData";
import { setAside } from "./sparen/actions";

const NEW_BUCKET = "nieuw";
const field = "rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25";

/** Na de laatste dag van een periode: wat er overbleef, met één knop om dat in een spaarpotje te zetten. */
export default function ClosingCard({ closing }: { closing: Closing }) {
  const { showToast } = useToast();
  const [amount, setAmount] = useState(String(closing.surplus));
  const [bucket, setBucket] = useState(closing.buckets[0]?.id ?? NEW_BUCKET);
  const [newName, setNewName] = useState("Spaarpotje");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("label", closing.label);
      formData.set("amount", amount);
      if (bucket === NEW_BUCKET) formData.set("new_bucket_name", newName);
      else formData.set("bucket_id", bucket);
      await setAside(formData);
      setDone(true);
      showToast("Het overschot staat in je spaarpotje.");
    } catch (err) {
      setError(actionErrorMessage(err, "Opzij zetten mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (done) return null;

  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="afsluiting">
      <h2 id="afsluiting" className="text-sm font-medium text-foreground">
        Je maand is afgesloten: {closing.periodName}
      </h2>
      <p className="mt-1 text-sm text-foreground">
        Er bleef <span className="font-semibold">{formatCurrency(closing.surplus)}</span> over. Zet je dat opzij in een spaarpotje, voordat het in je gewone uitgaven verdwijnt?
      </p>
      <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 items-end gap-3 sm:grid-cols-[8rem_1fr_auto]">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Bedrag (€)
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" required className={field} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          In welk spaarpotje?
          <select value={bucket} onChange={(e) => setBucket(e.target.value)} className={field}>
            {closing.buckets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
            <option value={NEW_BUCKET}>Een nieuw potje maken…</option>
          </select>
        </label>
        <Button type="submit" disabled={saving}>
          {saving ? "Bezig…" : "Opzij zetten"}
        </Button>
        {bucket === NEW_BUCKET && (
          <label className="flex flex-col gap-1 text-xs text-muted sm:col-span-3">
            Naam van het nieuwe potje
            <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} required className={field} />
          </label>
        )}
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
