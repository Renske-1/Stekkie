"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { formatCurrency, formatDate } from "@/lib/format";
import { categorizeTransaction, deleteTransaction } from "./actions";

export type Transaction = {
  id: string;
  date: string;
  amount: number;
  counterparty: string | null;
  description: string | null;
  status: "nieuw" | "vast" | "onvoorzien" | "genegeerd";
  section_id: string | null;
};

export type SectionOption = { id: string; label: string; type: "inkomsten" | "uitgaven" };

function valueOf(t: Transaction, sectionIds: Set<string>) {
  if (t.status === "vast" && t.section_id && sectionIds.has(t.section_id)) return `section:${t.section_id}`;
  if (t.status === "onvoorzien" || t.status === "genegeerd") return t.status;
  return "nieuw";
}

export default function TransactionList({
  transactions,
  sections,
}: {
  transactions: Transaction[];
  sections: SectionOption[];
}) {
  const { showToast } = useToast();
  const [alsoSimilar, setAlsoSimilar] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const sectionIds = new Set(sections.map((s) => s.id));

  async function handleChange(t: Transaction, value: string) {
    setBusyId(t.id);
    try {
      const { others } = await categorizeTransaction(t.id, value, alsoSimilar);
      if (others > 0) showToast(`Ook ${others} andere regel${others === 1 ? "" : "s"} van dezelfde partij ingedeeld.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Indelen mislukt.", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (transactions.length === 0) {
    return <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Geen regels gevonden.</p>;
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <label className="mb-3 flex items-center gap-2 text-xs text-muted">
        <input type="checkbox" checked={alsoSimilar} onChange={(e) => setAlsoSimilar(e.target.checked)} className="h-4 w-4" />
        Onthoud mijn keuze voor deze tegenpartij en deel gelijke nieuwe regels meteen in
      </label>
      <ul className="divide-y divide-border">
        {transactions.map((t) => {
          const value = valueOf(t, sectionIds);
          return (
            <li key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{t.counterparty || t.description || "—"}</p>
                <p className="truncate text-xs text-muted">
                  {formatDate(t.date)}
                  {t.counterparty && t.description ? ` · ${t.description}` : ""}
                </p>
              </div>
              <span
                className={`shrink-0 text-sm font-semibold ${t.amount < 0 ? "text-foreground" : "text-[var(--huis-groen)]"}`}
              >
                {formatCurrency(Number(t.amount))}
              </span>
              <select
                aria-label={`Indeling van ${t.counterparty || t.description || "transactie"}`}
                value={value}
                disabled={busyId === t.id}
                onChange={(e) => handleChange(t, e.target.value)}
                className={`w-full rounded-lg border bg-surface px-2 py-1.5 text-xs sm:w-56 ${
                  value === "nieuw" ? "border-yellow-500" : "border-border"
                }`}
              >
                <option value="nieuw">Nog niet ingedeeld</option>
                <optgroup label="Uitgaven (vast budget)">
                  {sections
                    .filter((s) => s.type === "uitgaven")
                    .map((s) => (
                      <option key={s.id} value={`section:${s.id}`}>
                        {s.label}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Inkomsten">
                  {sections
                    .filter((s) => s.type === "inkomsten")
                    .map((s) => (
                      <option key={s.id} value={`section:${s.id}`}>
                        {s.label}
                      </option>
                    ))}
                </optgroup>
                <option value="onvoorzien">Overige uitgave (buiten vast budget)</option>
                <option value="genegeerd">Negeren (telt niet mee)</option>
              </select>
              <ConfirmDeleteButton
                action={deleteTransaction.bind(null, t.id)}
                className="shrink-0 self-start text-xs text-muted hover:text-danger sm:self-center"
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
