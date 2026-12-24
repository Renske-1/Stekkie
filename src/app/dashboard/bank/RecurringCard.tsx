"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { formatCurrency } from "@/lib/format";
import type { RecurringSuggestion } from "@/lib/recurring";
import { addRecurringToBudget } from "./actions";

type SectionChoice = { id: string; label: string; type: "inkomsten" | "uitgaven" };

/** Betalingen die elke maand terugkomen en nog niet in Vast budget staan, met een knop om ze toe te voegen. */
export default function RecurringCard({ suggestions, sections }: { suggestions: RecurringSuggestion[]; sections: SectionChoice[] }) {
  const { showToast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const visible = suggestions.filter((s) => !added.has(s.key));
  if (visible.length === 0) return null;

  async function handleAdd(s: RecurringSuggestion, sectionId: string) {
    setBusyKey(s.key);
    try {
      const form = new FormData();
      form.set("name", s.name);
      form.set("amount", String(s.amount));
      form.set("pay_day", String(s.payDay));
      form.set("section_id", sectionId);
      form.set("direction", s.direction);
      form.set("tx_ids", s.txIds.join(","));
      await addRecurringToBudget(form);
      setAdded((prev) => new Set(prev).add(s.key));
      showToast(`${s.name} staat nu in Vast budget.`);
    } catch (err) {
      showToast(actionErrorMessage(err, "Toevoegen mislukt."), "error");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="terugkerend">
      <h2 id="terugkerend" className="text-sm font-medium text-foreground">
        Mogelijke vaste lasten ({visible.length})
      </h2>
      <p className="mt-1 text-xs text-muted">
        Deze betalingen kwamen in minstens drie maanden terug met ongeveer hetzelfde bedrag. Voeg ze toe aan Vast budget, dan ziet Stekkie ze vanzelf als betaald en komen nieuwe regels erbij.
      </p>
      <ul className="mt-3 divide-y divide-border">
        {visible.map((s) => {
          const options = sections.filter((x) => x.type === (s.direction === "inkomst" ? "inkomsten" : "uitgaven"));
          const sectionId = chosen[s.key] ?? s.sectionId ?? options[0]?.id ?? "";
          return (
            <li key={s.key} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{s.name}</p>
                <p className="text-xs text-muted">
                  {formatCurrency(s.amount)} per maand, meestal rond de {s.payDay}e · {s.months} maanden · {s.direction === "inkomst" ? "inkomen" : "uitgave"}
                </p>
              </div>
              <select
                aria-label={`Subpost voor ${s.name}`}
                value={sectionId}
                onChange={(e) => setChosen((c) => ({ ...c, [s.key]: e.target.value }))}
                className="w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-xs sm:w-48"
              >
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Button type="button" onClick={() => handleAdd(s, sectionId)} disabled={busyKey === s.key || !sectionId} className="sm:w-fit">
                {busyKey === s.key ? "Bezig…" : "Toevoegen"}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
