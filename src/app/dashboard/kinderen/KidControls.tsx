"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { addParentTransaction, markGoalBought, payAllowance, reviewGoal, reviewTransaction } from "./actions";

function useRun() {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  async function run(task: () => Promise<unknown>, success: string) {
    setPending(true);
    try {
      await task();
      showToast(success);
    } catch (err) {
      showToast(actionErrorMessage(err, "Er ging iets mis."), "error");
    } finally {
      setPending(false);
    }
  }
  return { pending, run };
}

export function PayAllowanceButton({ kidId, label }: { kidId: string; label: string }) {
  const { pending, run } = useRun();
  return (
    <Button type="button" disabled={pending} onClick={() => run(() => payAllowance(kidId), "Zakgeld uitbetaald.")}>
      {pending ? "Bezig…" : label}
    </Button>
  );
}

/** Goedkeuren/afwijzen van een bijverdienste, met de mogelijkheid het bedrag aan te passen. */
export function ReviewTransactionButtons({ id, amount }: { id: string; amount: number }) {
  const { pending, run } = useRun();
  const [value, setValue] = useState(String(amount).replace(".", ","));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-1 text-xs text-muted">
        €
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode="decimal"
          aria-label="Bedrag"
          className="w-20 rounded-lg border border-border bg-surface px-2 py-1 text-sm"
        />
      </label>
      <Button
        type="button"
        disabled={pending}
        onClick={() => run(() => reviewTransaction(id, true, Number(value.replace(",", "."))), "Goedgekeurd.")}
        className="px-3 py-1"
      >
        Goedkeuren
      </Button>
      <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => reviewTransaction(id, false), "Afgewezen.")} className="px-3 py-1">
        Afwijzen
      </Button>
    </div>
  );
}

export function ReviewGoalButtons({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <div className="flex gap-2">
      <Button type="button" disabled={pending} onClick={() => run(() => reviewGoal(id, true), "Spaarpotje goedgekeurd.")} className="px-3 py-1">
        Goedkeuren
      </Button>
      <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => reviewGoal(id, false), "Afgewezen.")} className="px-3 py-1">
        Afwijzen
      </Button>
    </div>
  );
}

export function ParentTransactionForm({ kidId }: { kidId: string }) {
  const { pending, run } = useRun();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        void run(async () => {
          await addParentTransaction(kidId, new FormData(form));
          form.reset();
        }, "Geboekt.");
      }}
      className="flex flex-col gap-3"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input label="Bedrag (€, min voor eraf)" name="amount" required inputMode="decimal" placeholder="Bijv. 10 of -3,50" />
        <div className="sm:col-span-2">
          <Input label="Waarvoor?" name="note" maxLength={120} placeholder="Bijv. Cadeau van opa" />
        </div>
      </div>
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Bezig…" : "Boeken"}
      </Button>
    </form>
  );
}

export function BoughtForm({ goalId, saved }: { goalId: string; saved: number }) {
  const { pending, run } = useRun();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant="secondary" className="px-3 py-1" onClick={() => setOpen(true)}>
        Gekocht
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        void run(() => markGoalBought(goalId, data), "Gemarkeerd als gekocht.");
      }}
      className="flex flex-wrap items-end gap-2"
    >
      <Input label="Wat kostte het? (€)" name="price" inputMode="decimal" defaultValue={String(saved).replace(".", ",")} />
      <Button type="submit" disabled={pending} className="px-3 py-1">
        Bevestigen
      </Button>
      <Button type="button" variant="secondary" className="px-3 py-1" onClick={() => setOpen(false)}>
        Annuleren
      </Button>
    </form>
  );
}
