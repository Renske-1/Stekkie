"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { todayISO } from "@/lib/format";
import { currentPeriod, MAX_START_DAY, periodText } from "@/lib/period";
import { setMonthStartDay } from "./actions";

const DAYS = Array.from({ length: MAX_START_DAY }, (_, i) => i + 1);

export default function MonthStartForm({ startDay }: { startDay: number }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [value, setValue] = useState(startDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const label = currentPeriod(todayISO(), value);
  const range = periodText(label, value);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await setMonthStartDay(value);
      showToast("Opgeslagen. Je maand begint nu op de " + value + "e.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-5 rounded-xl bg-surface p-5 shadow-sm">
      <div className="sm:w-72">
        <Select label="Mijn maand begint op de" name="start_day" value={String(value)} onChange={(e) => setValue(Number(e.target.value))}>
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d === 1 ? "1e (gewone kalendermaand)" : `${d}e`}
            </option>
          ))}
        </Select>
      </div>

      <p className="text-sm text-foreground">
        {range ? (
          <>
            Je huidige maand loopt dan van <span className="font-semibold">{range}</span>.
          </>
        ) : (
          "Je maand loopt dan van de 1e tot en met de laatste dag van de kalendermaand."
        )}
      </p>

      <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
        <li>
          Het geldt voor Overzicht, Huishoudboekje, Bankafschrift, Terugblik, de vaste lasten die je afvinkt en de meldingen. Een periode heet naar de maand waarin ze begint: &quot;oktober&quot; loopt dan van 20 oktober tot 19 november.
        </li>
        <li>Een vaste dag van een vaste last die vóór je startdag valt, hoort bij het begin van de volgende kalendermaand. Bij een maandstart op de 20e valt de 1e dus aan het eind van je maand.</li>
        <li>De Agenda blijft gewoon op kalendermaanden werken. Het geldt voor jullie allebei, want jullie delen één huishouden.</li>
      </ul>

      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" disabled={busy || value === startDay} className="w-fit">
        {busy ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}
