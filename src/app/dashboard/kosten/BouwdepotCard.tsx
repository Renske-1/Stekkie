"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { updateBouwdepot } from "./actions";

export default function BouwdepotCard({
  bouwdepotTotaal,
  betaald,
}: {
  bouwdepotTotaal: number | null;
  betaald: number;
}) {
  const [editing, setEditing] = useState(bouwdepotTotaal === null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateBouwdepot(new FormData(e.currentTarget));
      setEditing(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-1 text-sm font-medium text-foreground">Bouwdepot</h2>
        <p className="mb-4 text-xs text-muted">
          Het totale bedrag dat bij de hypotheekverstrekker gereserveerd staat voor de bouw/verbouwing. Zo
          zie je hieronder in één oogopslag hoeveel daarvan nog over is.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <Input
              label="Bouwdepot totaal (€)"
              name="bouwdepot_totaal"
              type="number"
              step="0.01"
              min="0"
              defaultValue={bouwdepotTotaal ?? undefined}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving} className="sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
            {bouwdepotTotaal !== null && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="text-xs text-muted hover:underline"
              >
                Annuleren
              </button>
            )}
          </div>
        </form>
        {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      </div>
    );
  }

  const totaal = bouwdepotTotaal ?? 0;
  const resterend = totaal - betaald;
  const voortgang = totaal > 0 ? Math.min(100, (betaald / totaal) * 100) : 0;

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <h2 className="text-sm font-medium text-foreground">Bouwdepot</h2>
        <button type="button" onClick={() => setEditing(true)} className="text-xs text-muted hover:underline">
          Wijzigen
        </button>
      </div>
      <p className="mt-2 text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(resterend)}</p>
      <p className="text-xs text-muted">nog over van {formatCurrency(totaal)}</p>
      <div className="mt-3 h-2 w-full rounded-full bg-black/10">
        <div
          className="h-2 rounded-full bg-[var(--huis-accent)] transition-all"
          style={{ width: `${voortgang}%` }}
        />
      </div>
      {resterend < 0 && (
        <p className="mt-2 text-xs text-danger">
          Je hebt al {formatCurrency(Math.abs(resterend))} meer betaald dan er in het bouwdepot zit.
        </p>
      )}
    </div>
  );
}
