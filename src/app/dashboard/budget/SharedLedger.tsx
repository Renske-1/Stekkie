"use client";

import { useState } from "react";
import { formatCurrency, formatDate } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { addSharedExpense, deleteSharedExpense } from "./actions";

type Split = {
  person1_name: string;
  person1_income: number;
  person2_name: string;
  person2_income: number;
  method: "inkomen" | "gelijk";
};

type Expense = {
  id: string;
  date: string;
  description: string;
  amount: number;
  paid_by: "person1" | "person2";
};

export default function SharedLedger({ split, expenses }: { split: Split; expenses: Expense[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addSharedExpense(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  const totalIncome = split.person1_income + split.person2_income;
  const gelijk = split.method === "gelijk" || totalIncome <= 0;
  const share1 = gelijk ? 0.5 : split.person1_income / totalIncome;

  const paidByPerson1 = expenses
    .filter((e) => e.paid_by === "person1")
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const paidByPerson2 = expenses
    .filter((e) => e.paid_by === "person2")
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const totalPaid = paidByPerson1 + paidByPerson2;

  const targetPerson1 = totalPaid * share1;
  const saldo = paidByPerson1 - targetPerson1; // > 0: persoon 1 heeft te veel betaald

  const saldoTekst =
    Math.abs(saldo) < 0.01
      ? "Jullie staan quitte."
      : saldo > 0
        ? `${split.person1_name} heeft ${formatCurrency(saldo)} te veel betaald — ${split.person2_name} is dat schuldig.`
        : `${split.person2_name} heeft ${formatCurrency(-saldo)} te veel betaald — ${split.person1_name} is dat schuldig.`;

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Gedeelde uitgaven</h2>
      <p className="mb-4 text-xs text-muted">
        Log wie welke gezamenlijke uitgave heeft betaald; het saldo houdt bij wie er per saldo nog
        wat tegoed heeft, op basis van de verdeling hierboven.
      </p>

      {expenses.length > 0 && (
        <div className="mb-4 rounded-lg bg-black/5 p-3 text-sm text-foreground">
          {saldoTekst}
          <p className="mt-1 text-xs text-muted">
            {split.person1_name} betaalde {formatCurrency(paidByPerson1)} · {split.person2_name} betaalde{" "}
            {formatCurrency(paidByPerson2)} · totaal {formatCurrency(totalPaid)}
          </p>
        </div>
      )}

      <AddCard open={open} onOpenChange={setOpen} label="Uitgave toevoegen" title="Gedeelde uitgave toevoegen">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Input
            label="Datum"
            type="date"
            name="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
          <div className="sm:col-span-2">
            <Input label="Omschrijving" name="description" required />
          </div>
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Select label="Betaald door" name="paid_by" required>
            <option value="person1">{split.person1_name}</option>
            <option value="person2">{split.person2_name}</option>
          </Select>
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:col-span-4 sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      {expenses.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1 divide-y divide-border text-sm">
          {expenses.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 flex-1 truncate">
                {formatDate(e.date)} · {e.description}{" "}
                <span className="text-muted">
                  ({e.paid_by === "person1" ? split.person1_name : split.person2_name})
                </span>
              </span>
              <span className="shrink-0 font-medium text-foreground">{formatCurrency(Number(e.amount))}</span>
              <ConfirmDeleteButton action={deleteSharedExpense.bind(null, e.id)} className="shrink-0 text-xs text-muted hover:text-danger" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
