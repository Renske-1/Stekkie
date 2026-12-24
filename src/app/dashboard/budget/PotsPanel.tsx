"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { actionErrorMessage } from "@/lib/clientErrors";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Pot, PotCategory } from "@/lib/pots";
import { addPotEntry, deletePotEntry, startPot, stopPot } from "./potActions";

const MOVES_SHOWN = 12;

/** Hoeveel er in de potjes Reserveringen, Onderhoud en Onvoorzien zit. */
export default function PotsPanel({ pots }: { pots: Pot[] }) {
  const { showToast } = useToast();
  const [openCategory, setOpenCategory] = useState<PotCategory | null>(null);
  const [restarting, setRestarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = pots.filter((p) => p.perMonth > 0 || p.state);
  const open = pots.find((p) => p.category === openCategory) ?? null;
  if (visible.length === 0) return null;

  function show(category: PotCategory | null) {
    setError(null);
    setRestarting(false);
    setOpenCategory(category);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>, save: (formData: FormData) => Promise<void>, done: string, after: () => void) {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);
    setError(null);
    try {
      await save(new FormData(form));
      form.reset();
      showToast(done);
      after();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {visible.map((pot) => (
          <button key={pot.category} type="button" onClick={() => show(pot.category)} className="flex flex-col gap-1 rounded-xl bg-surface p-4 text-left shadow-sm hover:bg-black/5">
            <span className="flex w-full items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-foreground">{pot.label}</span>
              <span className="text-xs whitespace-nowrap text-muted">+ {formatCurrency(pot.perMonth)} p/m</span>
            </span>
            {pot.state ? (
              <>
                <span className={`text-xl font-semibold ${pot.state.balance < 0 ? "text-danger" : "text-[var(--huis-groen)]"}`}>{formatCurrency(pot.state.balance)}</span>
                <span className="text-xs text-muted">
                  Sinds {formatDate(pot.state.since)}: {formatCurrency(pot.state.deposited)} erbij, {formatCurrency(pot.state.spent)} eruit
                </span>
              </>
            ) : (
              <span className="text-sm text-[var(--huis-accent)]">Begin met bijhouden</span>
            )}
          </button>
        ))}
      </div>

      <EditDialog open={open !== null} onClose={() => show(null)} title={open?.label ?? "Potje"}>
        {open && (!open.state || restarting) && (
          <form key={`start-${open.category}`} onSubmit={(e) => submit(e, startPot.bind(null, open.category), `${open.label} wordt bijgehouden.`, () => setRestarting(false))} className="flex flex-col gap-4">
            <Input label="Wat zit er nu in? (€)" type="number" id="pot-start" name="amount" step="0.01" min="0" inputMode="decimal" required />
            <p className="text-xs text-muted">
              Reken het bedrag van deze maand mee. Vanaf volgende maand komt er vanzelf bij wat je in Vast budget voor {open.label} hebt staan, nu {formatCurrency(open.perMonth)}.
              {restarting ? " Wat er tot nu toe in en uit ging, telt dan niet meer mee." : ""}
            </p>
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:w-fit">
              {saving ? "Bezig…" : restarting ? "Opnieuw beginnen" : "Beginnen"}
            </Button>
          </form>
        )}

        {open?.state && !restarting && (
          <div className="flex flex-col gap-4">
            <p className={`text-2xl font-semibold ${open.state.balance < 0 ? "text-danger" : "text-[var(--huis-groen)]"}`}>{formatCurrency(open.state.balance)}</p>
            <p className="text-xs text-muted">
              Een uitgave gaat er vanzelf af als je hem in het huishoudboekje of bij je bankregels aan een post van {open.label} koppelt
              {open.category === "buffer" ? ", of als onvoorzien boekt" : ""}. Overboekingen naar je eigen spaarrekening zet je bij de bankregels op negeren.
            </p>

            <ul className="flex max-h-60 flex-col divide-y divide-border overflow-y-auto text-sm">
              {open.state.moves.slice(0, MOVES_SHOWN).map((move) => (
                <li key={move.key} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-foreground">{move.label}</span>
                    <span className="text-xs text-muted">{formatDate(move.date)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={move.amount < 0 ? "text-danger" : "text-[var(--huis-groen)]"}>
                      {move.amount > 0 ? "+ " : ""}
                      {formatCurrency(move.amount)}
                    </span>
                    {move.entryId && <ConfirmDeleteButton action={deletePotEntry.bind(null, move.entryId)} label="✕" ariaLabel={`${move.label} verwijderen`} className="text-muted hover:text-danger" />}
                  </span>
                </li>
              ))}
            </ul>
            {open.state.moves.length > MOVES_SHOWN && <p className="text-xs text-muted">Je ziet de laatste {MOVES_SHOWN} van {open.state.moves.length}.</p>}

            <form key={`entry-${open.category}`} onSubmit={(e) => submit(e, addPotEntry.bind(null, open.category), "Opgeslagen.", () => {})} className="grid grid-cols-2 gap-3 border-t border-border pt-4 sm:items-end">
              <Select label="Zelf aanpassen" id="pot-type" name="type" defaultValue="erbij">
                <option value="erbij">Extra erin</option>
                <option value="eruit">Eruit halen</option>
              </Select>
              <Input label="Bedrag (€)" type="number" id="pot-amount" name="amount" step="0.01" min="0.01" inputMode="decimal" required />
              <div className="col-span-2">
                <Input label="Waarvoor? (optioneel)" id="pot-note" name="note" maxLength={120} />
              </div>
              {error && <p className="col-span-2 text-xs text-danger">{error}</p>}
              <Button type="submit" disabled={saving} className="col-span-2 sm:w-fit">
                {saving ? "Bezig…" : "Opslaan"}
              </Button>
            </form>

            <div className="flex gap-4 border-t border-border pt-3 text-xs">
              <button type="button" onClick={() => setRestarting(true)} className="text-muted hover:text-foreground">
                Opnieuw beginnen met een ander bedrag
              </button>
              <ConfirmDeleteButton action={stopPot.bind(null, open.category)} label="Stoppen met bijhouden" className="text-muted hover:text-danger" />
            </div>
          </div>
        )}
      </EditDialog>
    </>
  );
}
