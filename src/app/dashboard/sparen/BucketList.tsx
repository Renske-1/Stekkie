"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { bucketPlan } from "@/lib/savingsGoal";
import { addEntry, deleteBucket, deleteEntry, updateBucket } from "./actions";

type Entry = { id: string; amount: number; date: string; note: string | null };
type Bucket = {
  id: string;
  name: string;
  target_amount: number | null;
  target_date?: string | null;
  note: string | null;
  balance: number;
  entries: Entry[];
};

export default function BucketList({ buckets }: { buckets: Bucket[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entryErrors, setEntryErrors] = useState<Record<string, string>>({});

  const editingBucket = buckets.find((b) => b.id === editingId) ?? null;

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateBucket(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleEntrySubmit(bucketId: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEntryErrors((prev) => ({ ...prev, [bucketId]: "" }));
    const form = e.currentTarget;
    try {
      const formData = new FormData(form);
      await addEntry(bucketId, formData);
      form.reset();
    } catch (err) {
      setEntryErrors((prev) => ({
        ...prev,
        [bucketId]: actionErrorMessage(err, "Opslaan mislukt."),
      }));
    }
  }

  if (buckets.length === 0) {
    return (
      <EmptyState scene="plant" title="Nog geen spaarpotjes">Maak er een voor iets waar je naartoe spaart.</EmptyState>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {buckets.map((b) => {
          const voortgang =
            b.target_amount != null
              ? Math.min(100, Math.max(0, (b.balance / Number(b.target_amount)) * 100))
              : null;

          return (
            <div key={b.id} className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">{b.name}</p>
                  {b.note && <p className="text-xs text-muted">{b.note}</p>}
                </div>
                <div className="flex shrink-0 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEditingId(b.id);
                    }}
                    className="text-xs text-muted hover:text-[var(--huis-accent)]"
                  >
                    Bewerken
                  </button>
                  <ConfirmDeleteButton
                    action={deleteBucket.bind(null, b.id)}
                    confirmText={
                      b.entries.length > 0
                        ? `Verwijdert ook de ${b.entries.length} inleg/opname(s) hierin.`
                        : undefined
                    }
                  />
                </div>
              </div>

              <p className="text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(b.balance)}</p>

              {voortgang != null && (
                <>
                  <div className="h-2 w-full rounded-full bg-black/10">
                    <div
                      className="h-2 rounded-full bg-[var(--huis-accent)] transition-all"
                      style={{ width: `${voortgang}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted">van {formatCurrency(Number(b.target_amount))} doel</p>
                  {(() => {
                    const plan = bucketPlan(Number(b.target_amount), b.balance, b.target_date ?? null, todayISO());
                    if (!plan) return null;
                    if (plan.reached) return <p className="text-xs font-medium text-[var(--huis-groen)]">Doel bereikt 🎉</p>;
                    if (plan.overdue) return <p className="text-xs text-danger">De streefdatum is voorbij. Er is nog {formatCurrency(plan.remaining)} nodig.</p>;
                    if (plan.perMonth === null) return <p className="text-xs text-muted">Nog {formatCurrency(plan.remaining)} nodig. Vul een streefdatum in om te zien wat je per maand moet sparen.</p>;
                    return (
                      <p className="rounded-lg bg-black/5 px-3 py-2 text-xs text-foreground">
                        Nog {formatCurrency(plan.remaining)} nodig: zet <span className="font-semibold">{formatCurrency(plan.perMonth)} per maand</span> opzij tot {formatDate(b.target_date!)}.
                      </p>
                    );
                  })()}
                </>
              )}

              <form
                onSubmit={(e) => handleEntrySubmit(b.id, e)}
                className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:grid-cols-4 sm:items-end"
              >
                <Select label="Type" name="type" defaultValue="inleg">
                  <option value="inleg">Inleg</option>
                  <option value="opname">Opname</option>
                </Select>
                <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
                <Input
                  label="Datum"
                  type="date"
                  name="date"
                  defaultValue={todayISO()}
                />
                <Button type="submit" className="sm:w-fit">
                  Toevoegen
                </Button>
              </form>
              {entryErrors[b.id] && <p className="text-xs text-danger">{entryErrors[b.id]}</p>}

              {b.entries.length > 0 && (
                <ul className="flex flex-col gap-1 text-xs text-muted">
                  {b.entries.slice(0, 5).map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {formatDate(e.date)}
                        {e.note ? ` · ${e.note}` : ""}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className={e.amount >= 0 ? "text-[var(--huis-groen)]" : "text-danger"}>
                          {e.amount >= 0 ? "+" : ""}
                          {formatCurrency(e.amount)}
                        </span>
                        <ConfirmDeleteButton
                          action={deleteEntry.bind(null, e.id)}
                          label="×"
                          ariaLabel="Verwijderen"
                          className="hover:text-danger"
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <EditDialog open={editingBucket !== null} onClose={() => setEditingId(null)} title="Spaarpotje bewerken">
        {editingBucket && (
          <form onSubmit={(e) => handleEditSubmit(editingBucket.id, e)} className="flex flex-col gap-4">
            <Input label="Naam" name="name" defaultValue={editingBucket.name} required />
            <Input
              label="Doelbedrag (optioneel)"
              type="number"
              name="target_amount"
              step="0.01"
              min="0"
              defaultValue={editingBucket.target_amount ?? ""}
            />
            <Input label="Streefdatum (optioneel)" type="date" name="target_date" defaultValue={editingBucket.target_date ?? ""} />
            <Input label="Notitie (optioneel)" name="note" defaultValue={editingBucket.note ?? ""} />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
