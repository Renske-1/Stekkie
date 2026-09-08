"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { clearVuilnisAdres, setVuilnisAdres } from "./actions";

export default function VuilnisAdresForm({ adres }: { adres: string | null }) {
  const [editing, setEditing] = useState(adres === null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await setVuilnisAdres(new FormData(e.currentTarget));
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setSaving(true);
    try {
      await clearVuilnisAdres();
      setEditing(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verwijderen mislukt.");
    } finally {
      setSaving(false);
    }
  }

  if (!editing && adres) {
    return (
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Adres</h2>
            <p className="text-sm text-muted">{adres}</p>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="shrink-0 text-xs text-muted hover:underline">
            Wijzigen
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Adres instellen</h2>
      <p className="mb-4 text-xs text-muted">
        Werkt via de Afvalstoffendienst (&apos;s-Hertogenbosch, Heusden, Oisterwijk, Vught en Bernheze). Woon
        je buiten dat gebied, dan kan deze koppeling helaas geen data ophalen.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-40">
          <Input label="Postcode" name="postcode" placeholder="1234AB" required />
        </div>
        <div className="sm:w-32">
          <Input label="Huisnummer" name="huisnummer" placeholder="19 of 19G" required />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Opslaan"}
          </Button>
          {adres && (
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className="text-xs text-muted hover:underline">
              Annuleren
            </button>
          )}
        </div>
      </form>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      {adres && (
        <button type="button" onClick={handleRemove} disabled={saving} className="mt-3 text-xs text-muted hover:text-danger">
          Adres verwijderen
        </button>
      )}
    </div>
  );
}
