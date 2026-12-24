"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import AddCard from "@/components/ui/AddCard";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { formatDate } from "@/lib/format";
import { METER_KINDS, usageSegments, yearlyForecast, type MeterKind } from "@/lib/energy";
import { addReading, deleteReading } from "./actions";

export type StoredReading = { id: string; date: string; kind: MeterKind; reading: number };

const number = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (date: string) => shortDate.format(new Date(`${date}T00:00:00Z`)).replace(".", "");

export default function EnergyView({ readings, today }: { readings: StoredReading[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addReading(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const kinds = (Object.keys(METER_KINDS) as MeterKind[]).filter((k) => readings.some((r) => r.kind === k));

  return (
    <>
      <AddCard open={open} onOpenChange={setOpen} label="Meterstand noteren" title="Meterstand noteren">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Select label="Wat" name="kind" defaultValue="stroom">
            {(Object.keys(METER_KINDS) as MeterKind[]).map((k) => (
              <option key={k} value={k}>
                {METER_KINDS[k].label} ({METER_KINDS[k].unit})
              </option>
            ))}
          </Select>
          <Input label="Datum" type="date" name="date" defaultValue={today} required />
          <Input label="Meterstand" type="number" name="reading" step="0.01" min="0" required />
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Opslaan"}
          </Button>
          <p className="text-xs text-muted sm:col-span-4">Bij stroom met een dag- en nachttarief tel je beide standen bij elkaar op. Noteer bij voorkeur elke maand op dezelfde dag.</p>
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        </form>
      </AddCard>

      {kinds.length === 0 && (
        <EmptyState scene="stekker" title="Nog geen meterstanden">
          Noteer nu je eerste stand en over een paar weken de volgende: dan ziet Stekkie wat je verbruikt. Hoe langer je het bijhoudt, hoe beter de verwachting voor het jaar.
        </EmptyState>
      )}

      {kinds.map((kind) => {
        const own = readings.filter((r) => r.kind === kind);
        const segments = usageSegments(own);
        const forecast = yearlyForecast(segments);
        const unit = METER_KINDS[kind].unit;
        const maxPerDay = Math.max(0.0001, ...segments.map((s) => s.perDay));
        return (
          <section key={kind} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm" aria-labelledby={`energie-${kind}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`energie-${kind}`} className="text-sm font-medium text-foreground">
                {METER_KINDS[kind].label}
              </h2>
              {forecast !== null ? (
                <span className="text-sm text-foreground">
                  Verwacht per jaar: <span className="font-semibold">± {whole.format(forecast)} {unit}</span>
                </span>
              ) : (
                <span className="text-xs text-muted">Voor een verwachting zijn minstens twee weken aan metingen nodig.</span>
              )}
            </div>

            {segments.length > 0 && (
              <ul className="flex flex-col gap-2">
                {[...segments].reverse().slice(0, 8).map((s) => (
                  <li key={s.to} className="flex items-center gap-3 text-xs">
                    <span className="w-28 shrink-0 text-muted">
                      {short(s.from)} – {short(s.to)}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/10" aria-hidden="true">
                      <span className="block h-full rounded-full bg-[var(--huis-accent)]" style={{ width: `${(s.perDay / maxPerDay) * 100}%` }} />
                    </span>
                    <span className="w-44 shrink-0 text-right text-foreground">
                      {number.format(s.used)} {unit} <span className="text-muted">({number.format(s.perDay)} per dag)</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <details className="text-xs">
              <summary className="cursor-pointer text-muted hover:text-foreground">Alle standen ({own.length})</summary>
              <ul className="mt-2 divide-y divide-border">
                {own.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-1.5">
                    <span className="text-muted">{formatDate(r.date)}</span>
                    <span className="flex items-center gap-3 text-foreground">
                      {number.format(r.reading)} {unit}
                      <ConfirmDeleteButton action={deleteReading.bind(null, r.id)} label="×" ariaLabel="Meterstand verwijderen" className="px-1 text-base text-muted hover:text-danger" />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </section>
        );
      })}
    </>
  );
}
