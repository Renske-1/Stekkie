"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { clearLockCode, setLockCode } from "../lockActions";

export default function LockCodeForm({ hasLockCode }: { hasLockCode: boolean }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const formData = new FormData(e.currentTarget);
      await setLockCode(formData);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClear() {
    setError(null);
    setBusy(true);
    try {
      await clearLockCode();
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Uitschakelen mislukt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Toegangscode</h2>
      <p className="mb-4 text-xs text-muted">
        Optioneel: een vergrendelscherm dat verschijnt na 10 minuten niets doen — handig als het
        scherm ergens toegankelijk ligt. Je blijft gewoon ingelogd, alleen het scherm wordt geblokkeerd
        tot je de code opnieuw invult. Een nieuwe code bestaat uit minstens 6 cijfers.
      </p>

      {!editing && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-foreground">
            {hasLockCode ? "Toegangscode is ingesteld." : "Nog geen toegangscode ingesteld."}
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs text-[var(--huis-accent)] hover:underline"
          >
            {hasLockCode ? "Wijzigen" : "Instellen"}
          </button>
          {hasLockCode && (
            <button
              type="button"
              onClick={handleClear}
              disabled={busy}
              className="text-xs text-muted hover:text-danger disabled:opacity-60"
            >
              Uitschakelen
            </button>
          )}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Input
            label="Nieuwe code"
            type="password"
            inputMode="numeric"
            name="code"
            minLength={6}
            pattern="[0-9]*"
            required
          />
          <Input
            label="Bevestig code"
            type="password"
            inputMode="numeric"
            name="confirm"
            minLength={6}
            pattern="[0-9]*"
            required
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy} className="sm:w-fit">
              {busy ? "Bezig…" : "Opslaan"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:bg-black/5"
            >
              Annuleren
            </button>
          </div>
        </form>
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
