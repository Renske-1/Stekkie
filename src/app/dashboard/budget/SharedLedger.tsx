"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { computeLedgerBalance } from "@/lib/costSplit";
import { useToast } from "@/components/ToastProvider";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { addSharedExpense, deleteSharedExpense, settleSharedExpenses } from "./actions";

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
  kind?: "uitgave" | "verrekening";
};

type Person = "person1" | "person2";

export default function SharedLedger({
  split,
  expenses,
  myPerson,
}: {
  split: Split;
  expenses: Expense[];
  myPerson: Person | null;
}) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settling, setSettling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = (person: Person) => (person === "person1" ? split.person1_name : split.person2_name);
  const label = (person: Person) => (person === myPerson ? `${name(person)} (jij)` : name(person));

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
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const balance = computeLedgerBalance(expenses, split);
  const { settle } = balance;

  async function handleSettle() {
    if (!settle) return;
    const receiver: Person = settle.payer === "person1" ? "person2" : "person1";
    if (!window.confirm(`${name(settle.payer)} betaalt ${formatCurrency(settle.amount)} terug aan ${name(receiver)}. Vastleggen?`)) {
      return;
    }
    setSettling(true);
    try {
      await settleSharedExpenses(settle.payer, settle.amount);
      showToast("Afgerekend. Jullie staan weer quitte.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Afrekenen mislukt."), "error");
    } finally {
      setSettling(false);
    }
  }

  const saldoTekst = !settle
    ? "Jullie staan quitte."
    : `${label(settle.payer === "person1" ? "person2" : "person1")} heeft ${formatCurrency(settle.amount)} te veel betaald — ${label(settle.payer)} is dat schuldig.`;

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Gedeelde uitgaven</h2>
      <p className="mb-4 text-xs text-muted">
        Log wie welke gezamenlijke uitgave heeft betaald; het saldo houdt bij wie er per saldo nog
        wat tegoed heeft, op basis van de verdeling hierboven. Heeft de ander terugbetaald, klik dan op Afrekenen.
      </p>

      {expenses.length > 0 && (
        <div className="mb-4 rounded-lg bg-black/5 p-3 text-sm text-foreground">
          {saldoTekst}
          <p className="mt-1 text-xs text-muted">
            {label("person1")} betaalde {formatCurrency(balance.paid1)} · {label("person2")} betaalde{" "}
            {formatCurrency(balance.paid2)} · totaal {formatCurrency(balance.totalPaid)}
          </p>
          {settle && (
            <Button type="button" variant="secondary" onClick={handleSettle} disabled={settling} className="mt-3">
              {settling ? "Bezig…" : `Afrekenen: ${name(settle.payer)} betaalt ${formatCurrency(settle.amount)} terug`}
            </Button>
          )}
        </div>
      )}

      <AddCard open={open} onOpenChange={setOpen} label="Uitgave toevoegen" title="Gedeelde uitgave toevoegen">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Input label="Datum" type="date" name="date" defaultValue={todayISO()} required />
          <div className="sm:col-span-2">
            <Input label="Omschrijving" name="description" required />
          </div>
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Select label="Betaald door" name="paid_by" defaultValue={myPerson ?? "person1"} required>
            <option value="person1">{label("person1")}</option>
            <option value="person2">{label("person2")}</option>
          </Select>
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:col-span-4 sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      {expenses.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1 divide-y divide-border text-sm">
          {expenses.map((e) => {
            const isSettlement = e.kind === "verrekening";
            return (
              <li key={e.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 truncate">
                  {formatDate(e.date)} · {isSettlement ? `Terugbetaling aan ${name(e.paid_by === "person1" ? "person2" : "person1")}` : e.description}{" "}
                  <span className="text-muted">({label(e.paid_by)})</span>
                </span>
                <span className={`shrink-0 font-medium ${isSettlement ? "text-[var(--huis-groen)]" : "text-foreground"}`}>
                  {formatCurrency(Number(e.amount))}
                </span>
                <ConfirmDeleteButton
                  action={deleteSharedExpense.bind(null, e.id)}
                  className="shrink-0 text-xs text-muted hover:text-danger"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
