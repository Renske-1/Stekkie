"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { formatCurrency } from "@/lib/format";
import { STORES } from "@/lib/groceries";
import { saveMealSettings } from "./actions";

/** Je supermarkt en weekbudget, en hoeveel het weekmenu nu kost. */
export default function MealBudget({
  store,
  storeName,
  budget,
  weekCost,
  pricesFound,
}: {
  store: string | null;
  storeName: string;
  budget: number | null;
  weekCost: number;
  pricesFound: boolean;
}) {
  const [editing, setEditing] = useState(store === null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await saveMealSettings(new FormData(e.currentTarget));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Je supermarkt en weekbudget</h2>
          <p className="text-xs text-muted">Stekkie zoekt bij elk ingrediënt de prijs van vandaag bij deze supermarkt.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select label="Supermarkt" name="store" defaultValue={store ?? ""} required>
            <option value="" disabled>
              Kies je supermarkt
            </option>
            {STORES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </Select>
          <Input label="Weekbudget voor eten (€)" name="budget" inputMode="decimal" defaultValue={budget ?? ""} placeholder="bijv. 75" />
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Bezig…" : "Opslaan"}
          </Button>
          {store && (
            <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
              Annuleren
            </Button>
          )}
        </div>
      </form>
    );
  }

  const over = budget !== null && weekCost > budget;
  const share = budget ? Math.min(100, Math.round((weekCost / budget) * 100)) : 0;

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted">Deze week bij {storeName}</p>
          <p className="text-2xl font-semibold text-foreground">
            {formatCurrency(weekCost)}
            {budget !== null && <span className="text-base font-normal text-muted"> van {formatCurrency(budget)}</span>}
          </p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="text-xs text-[var(--huis-accent)] hover:underline">
          Supermarkt of budget wijzigen
        </button>
      </div>
      {budget !== null && (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-black/10">
            <div className={`h-full rounded-full ${over ? "bg-danger" : "bg-[var(--huis-accent)]"}`} style={{ width: `${share}%` }} />
          </div>
          <p className={`text-sm ${over ? "text-danger" : "text-muted"}`}>
            {over ? `${formatCurrency(weekCost - budget)} boven je budget.` : `Nog ${formatCurrency(budget - weekCost)} over.`}
          </p>
        </>
      )}
      {!pricesFound && <p className="text-xs text-danger">De prijzen konden even niet worden opgehaald. Probeer het later nog eens.</p>}
      <p className="text-xs text-muted">
        Prijzen van vandaag via het open prijzenbestand van{" "}
        <a href="https://github.com/supermarkt/checkjebon" target="_blank" rel="noreferrer" className="underline">
          Checkjebon
        </a>
        . Aanbiedingen tellen niet altijd mee.
      </p>
    </div>
  );
}
