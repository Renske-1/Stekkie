"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { deleteContractor, updateContractor } from "./actions";

type Contractor = {
  id: string;
  name: string;
  trade: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
};

export default function VakmensenList({ rows }: { rows: Contractor[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateContractor(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState scene="gereedschap" title="Nog geen vakmensen">Bewaar hier wie goed werk leverde, dan vind je het nummer zo terug.</EmptyState>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditingId(r.id);
                }}
                className="text-left font-medium text-foreground hover:text-[var(--huis-accent)] hover:underline"
              >
                {r.name}
              </button>
              {r.trade && (
                <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-xs text-[var(--huis-accent)]">
                  {r.trade}
                </span>
              )}
            </div>
            {r.phone && (
              <a href={`tel:${r.phone}`} className="text-sm text-muted hover:text-[var(--huis-accent)]">
                {r.phone}
              </a>
            )}
            {r.email && (
              <a href={`mailto:${r.email}`} className="text-sm text-muted hover:text-[var(--huis-accent)]">
                {r.email}
              </a>
            )}
            {r.note && <p className="text-sm text-muted">{r.note}</p>}
            <div className="mt-1 flex gap-3 border-t border-border pt-2">
              <ConfirmDeleteButton action={deleteContractor.bind(null, r.id)} />
            </div>
          </div>
        ))}
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Contact bewerken">
        {editingRow && (
          <form onSubmit={(e) => handleEditSubmit(editingRow.id, e)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Naam" name="name" defaultValue={editingRow.name} required />
            <Input label="Vakgebied" name="trade" list="vakgebieden" defaultValue={editingRow.trade ?? ""} />
            <Input label="Telefoonnummer" name="phone" type="tel" defaultValue={editingRow.phone ?? ""} />
            <Input label="E-mailadres" name="email" type="email" defaultValue={editingRow.email ?? ""} />
            <div className="sm:col-span-2">
              <Input label="Notitie" name="note" defaultValue={editingRow.note ?? ""} />
            </div>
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
