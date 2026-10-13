"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { actionErrorMessage } from "@/lib/clientErrors";
import { formatCurrency } from "@/lib/format";
import { suggestedSetAside, type SeasonalIncome } from "@/lib/huishoudboekje";
import { setAside } from "../sparen/actions";

export type BucketOption = { id: string; name: string };

const NEW_BUCKET = "nieuw";

function SetAsideRow({ income, buckets, alreadySet }: { income: SeasonalIncome; buckets: BucketOption[]; alreadySet: number }) {
  const { showToast } = useToast();
  const [amount, setAmount] = useState(String(suggestedSetAside(income.amount)));
  const [bucket, setBucket] = useState(buckets[0]?.id ?? NEW_BUCKET);
  const [newName, setNewName] = useState("Kleding kinderen");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("label", income.name);
      formData.set("amount", amount);
      if (bucket === NEW_BUCKET) formData.set("new_bucket_name", newName);
      else formData.set("bucket_id", bucket);
      await setAside(formData);
      showToast("Opzij gezet in je spaarpotje.");
    } catch (err) {
      setError(actionErrorMessage(err, "Opzij zetten mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-foreground">
        <span className="font-medium">{income.name}</span> ({formatCurrency(income.amount)}) komt deze maand binnen. Wil je er een deel van opzij zetten, bijvoorbeeld voor kleding?
      </p>
      {alreadySet > 0 && (
        <p className="rounded-lg bg-accent/10 px-3 py-2 text-xs text-[var(--huis-accent-dark)]">
          Deze maand heb je al {formatCurrency(alreadySet)} opzij gezet. Je kunt nog een bedrag toevoegen.
        </p>
      )}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[8rem_1fr_auto]">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Bedrag (€)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            required
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          In welk spaarpotje?
          <select
            value={bucket}
            onChange={(e) => setBucket(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
          >
            {buckets.map((b) => (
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
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={60}
              required
              className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
            />
          </label>
        )}
      </form>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Inkomsten die alleen in sommige maanden binnenkomen (kinderbijslag): met één knop een deel in een spaarpotje zetten. */
export default function SetAsideCard({
  incomes,
  buckets,
  alreadySet,
}: {
  incomes: SeasonalIncome[];
  buckets: BucketOption[];
  /** Naam van de inkomstenpost -> wat deze maand al opzij is gezet. */
  alreadySet: Record<string, number>;
}) {
  if (incomes.length === 0) return null;
  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-3 text-sm font-medium text-foreground">Opzij zetten</h2>
      <div className="flex flex-col gap-5 divide-y divide-border">
        {incomes.map((income) => (
          <div key={income.id} className="pt-5 first:pt-0">
            <SetAsideRow income={income} buckets={buckets} alreadySet={alreadySet[income.name] ?? 0} />
          </div>
        ))}
      </div>
    </section>
  );
}
