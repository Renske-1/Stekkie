"use client";

import { useState } from "react";
import { FREQUENTIE_LABEL } from "@/lib/budget";
import Select from "@/components/ui/Select";

const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

const PRESETS: { label: string; months: number[] }[] = [
  { label: "Elk kwartaal (jan, apr, jul, okt)", months: [1, 4, 7, 10] },
  { label: "Twee keer per jaar (jan, jul)", months: [1, 7] },
  { label: "Eén keer per jaar", months: [] },
];

/**
 * Hoe telt een post mee? Verdeeld over het jaar (het bedrag wordt omgerekend naar een maandbedrag) of alleen in
 * de maanden die je zelf aanvinkt (bijvoorbeeld kinderbijslag: elk kwartaal het hele bedrag, op die maanden).
 */
export default function ScheduleFields({
  defaultFrequency = "maand",
  defaultMonths = null,
}: {
  defaultFrequency?: string;
  defaultMonths?: number[] | null;
}) {
  const [mode, setMode] = useState<"verdeeld" | "maanden">(defaultMonths && defaultMonths.length > 0 ? "maanden" : "verdeeld");
  const [months, setMonths] = useState<Set<number>>(new Set(defaultMonths ?? []));

  const toggle = (m: number) =>
    setMonths((prev) => {
      const next = new Set(prev);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });

  return (
    <>
      <Select label="Hoe telt dit mee?" name="schedule" value={mode} onChange={(e) => setMode(e.target.value as "verdeeld" | "maanden")}>
        <option value="verdeeld">Verdeeld over het jaar (maandgemiddelde)</option>
        <option value="maanden">Alleen in de maanden die ik kies</option>
      </Select>

      {mode === "verdeeld" ? (
        <Select label="Frequentie" name="frequency" defaultValue={defaultFrequency} required>
          {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      ) : (
        <fieldset className="flex flex-col gap-2 sm:col-span-2">
          <legend className="mb-1 text-xs text-muted">
            In welke maanden? Het bedrag hierboven telt dan in elk van die maanden helemaal mee (op de 1e van de maand), en in de andere maanden niet.
          </legend>
          <div className="flex flex-wrap gap-2 text-xs">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setMonths(new Set(p.months))}
                className="rounded-full border border-border px-3 py-1 text-muted transition hover:text-foreground"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {MONTHS.map((label, i) => {
              const m = i + 1;
              const on = months.has(m);
              return (
                <label
                  key={m}
                  className={`cursor-pointer rounded-lg border px-2 py-1.5 text-center text-xs transition ${
                    on ? "border-[var(--huis-accent)] bg-accent/10 font-medium text-[var(--huis-accent)]" : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  <input type="checkbox" name="months" value={m} checked={on} onChange={() => toggle(m)} className="sr-only" />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </>
  );
}
