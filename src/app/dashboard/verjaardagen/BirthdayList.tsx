"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import AddCard from "@/components/ui/AddCard";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { formatCurrency } from "@/lib/format";
import type { Birthday } from "@/lib/birthdays";
import { addBirthday, deleteBirthday, updateBirthday } from "./actions";

type Row = Birthday & { next: string; daysUntil: number; turning: number | null };

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

function Fields({ birthday }: { birthday?: Row }) {
  return (
    <>
      <div className="sm:col-span-2">
        <Input label="Naam" name="name" defaultValue={birthday?.name ?? ""} required />
      </div>
      <Input label="Dag" type="number" name="day" min="1" max="31" defaultValue={birthday?.day ?? ""} required />
      <Select label="Maand" name="month" defaultValue={String(birthday?.month ?? 1)} required>
        {MONTHS.map((m, i) => (
          <option key={m} value={i + 1}>
            {m}
          </option>
        ))}
      </Select>
      <Input label="Geboortejaar (optioneel)" type="number" name="birth_year" min="1900" max="2100" defaultValue={birthday?.birth_year ?? ""} />
      <Input label="Cadeaubudget (€, optioneel)" type="number" name="gift_budget" step="0.01" min="0" defaultValue={birthday?.gift_budget ?? ""} />
      <div className="sm:col-span-2">
        <Input label="Cadeau-idee (optioneel)" name="gift_idea" defaultValue={birthday?.gift_idea ?? ""} placeholder="Een boek over koken" />
      </div>
    </>
  );
}

export default function BirthdayList({ birthdays }: { birthdays: Row[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = birthdays.find((b) => b.id === editingId) ?? null;
  const totalBudget = birthdays.reduce((sum, b) => sum + (b.gift_budget ?? 0), 0);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addBirthday(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setSaving(true);
    try {
      await updateBirthday(editing.id, new FormData(e.currentTarget));
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {birthdays.length > 0 && (
        <StatGrid columns={2}>
          <StatCard label="Verjaardagen" value={String(birthdays.length)} />
          <StatCard label="Cadeaubudget per jaar" value={formatCurrency(totalBudget)} tone="muted" hint="Van de verjaardagen waar je een bedrag bij invulde" />
        </StatGrid>
      )}

      <AddCard open={open} onOpenChange={setOpen} label="Nieuwe verjaardag" title="Nieuwe verjaardag">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Fields />
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      {birthdays.length === 0 ? (
        <EmptyState scene="cadeau" title="Nog geen verjaardagen">Voeg de eerste toe, dan herinnert Stekkie je op tijd.</EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
          {birthdays.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
              <button type="button" onClick={() => { setError(null); setEditingId(b.id); }} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-medium text-foreground hover:text-[var(--huis-accent)]">
                  {b.name}
                  {b.turning ? <span className="ml-2 text-xs font-normal text-muted">wordt {b.turning}</span> : null}
                </span>
                <span className="block truncate text-xs text-muted">
                  {b.day} {MONTHS[b.month - 1]}
                  {b.gift_budget !== null ? ` · budget ${formatCurrency(b.gift_budget)}` : ""}
                  {b.gift_idea ? ` · ${b.gift_idea}` : ""}
                </span>
              </button>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${b.daysUntil <= 14 ? "bg-yellow-500/10 text-yellow-700" : "bg-black/5 text-muted"}`}>
                {b.daysUntil === 0 ? "Vandaag!" : b.daysUntil === 1 ? "Morgen" : `Over ${b.daysUntil} dagen`}
              </span>
              <ConfirmDeleteButton action={deleteBirthday.bind(null, b.id)} />
            </li>
          ))}
        </ul>
      )}

      <EditDialog open={editing !== null} onClose={() => setEditingId(null)} title="Verjaardag bewerken">
        {editing && (
          <form key={editing.id} onSubmit={handleEdit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Fields birthday={editing} />
            {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
