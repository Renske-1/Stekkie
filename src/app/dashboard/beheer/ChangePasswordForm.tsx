"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import PasswordInput from "@/components/ui/PasswordInput";
import Button from "@/components/ui/Button";
import { changePassword } from "./actions";

export default function ChangePasswordForm() {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const formData = new FormData(e.currentTarget);
      await changePassword(formData);
      setEditing(false);
      setDone(true);
    } catch (err) {
      setError(actionErrorMessage(err, "Wijzigen mislukt."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Wachtwoord</h2>
      <p className="mb-4 text-xs text-muted">Het wachtwoord waarmee je inlogt.</p>

      {!editing && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setDone(false);
              setEditing(true);
            }}
            className="text-xs text-[var(--huis-accent)] hover:underline"
          >
            Wachtwoord wijzigen
          </button>
        </div>
      )}

      {editing && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex flex-col gap-1">
            <label htmlFor="current-password" className="text-xs text-muted">
              Huidig wachtwoord
            </label>
            <PasswordInput
              id="current-password"
              name="current_password"
              required
              autoComplete="current-password"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="new-password" className="text-xs text-muted">
              Nieuw wachtwoord
            </label>
            <PasswordInput
              id="new-password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="confirm-new-password" className="text-xs text-muted">
              Bevestig wachtwoord
            </label>
            <PasswordInput
              id="confirm-new-password"
              name="confirm_password"
              required
              minLength={8}
              autoComplete="new-password"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
            />
          </div>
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

      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
      {done && !error && <p className="mt-2 text-xs text-success">Wachtwoord gewijzigd.</p>}
    </div>
  );
}
