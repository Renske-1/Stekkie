"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { updateHouseholdSplit } from "./actions";

type Split = {
  person1_name: string;
  person1_income: number;
  person2_name: string;
  person2_income: number;
  method: "inkomen" | "gelijk";
};

export default function CostSplitCard({
  totaalUitgaven,
  split,
  myPerson,
}: {
  totaalUitgaven: number;
  split: Split;
  myPerson: "person1" | "person2" | null;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(split);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateHouseholdSplit(formData);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const totalIncome = preview.person1_income + preview.person2_income;
  const gelijk = preview.method === "gelijk" || totalIncome <= 0;
  const share1 = gelijk ? 0.5 : preview.person1_income / totalIncome;
  const share2 = gelijk ? 0.5 : preview.person2_income / totalIncome;

  return (
    <div className="rounded-xl border-l-4 border-[var(--huis-accent)] bg-accent/5 p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Kostenverdeling</h2>
      <p className="mb-4 text-xs text-muted">
        Rekenhulp om de maandelijkse uitgaven eerlijk te verdelen tussen twee personen.
      </p>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Naam persoon 1"
          hint={myPerson === "person1" ? "Dit ben jij." : myPerson === "person2" ? "Je partner." : undefined}
          name="person1_name"
          defaultValue={preview.person1_name}
          onChange={(e) => setPreview((p) => ({ ...p, person1_name: e.target.value }))}
        />
        <Input
          label="Inkomen persoon 1 (€/maand)"
          type="number"
          name="person1_income"
          step="0.01"
          min="0"
          defaultValue={preview.person1_income}
          onChange={(e) => setPreview((p) => ({ ...p, person1_income: Number(e.target.value) || 0 }))}
        />
        <Input
          label="Naam persoon 2"
          hint={myPerson === "person2" ? "Dit ben jij." : myPerson === "person1" ? "Je partner." : undefined}
          name="person2_name"
          defaultValue={preview.person2_name}
          onChange={(e) => setPreview((p) => ({ ...p, person2_name: e.target.value }))}
        />
        <Input
          label="Inkomen persoon 2 (€/maand)"
          type="number"
          name="person2_income"
          step="0.01"
          min="0"
          defaultValue={preview.person2_income}
          onChange={(e) => setPreview((p) => ({ ...p, person2_income: Number(e.target.value) || 0 }))}
        />
        <Select
          label="Verdeelmethode"
          name="method"
          defaultValue={preview.method}
          onChange={(e) => setPreview((p) => ({ ...p, method: e.target.value as Split["method"] }))}
        >
          <option value="inkomen">Naar rato van inkomen</option>
          <option value="gelijk">Gelijk verdelen</option>
        </Select>
        {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
          {saving ? "Bezig…" : "Opslaan"}
        </Button>
      </form>

      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <p className="text-sm text-muted">{preview.person1_name || "Persoon 1"} betaalt</p>
          <p className="text-xl font-semibold text-foreground">
            {formatCurrency(totaalUitgaven * share1)}{" "}
            <span className="text-sm text-muted">({Math.round(share1 * 100)}%)</span>
          </p>
        </div>
        <div>
          <p className="text-sm text-muted">{preview.person2_name || "Persoon 2"} betaalt</p>
          <p className="text-xl font-semibold text-foreground">
            {formatCurrency(totaalUitgaven * share2)}{" "}
            <span className="text-sm text-muted">({Math.round(share2 * 100)}%)</span>
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        Gebaseerd op totale uitgaven van {formatCurrency(totaalUitgaven)} / maand.
      </p>
    </div>
  );
}
