"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { clearLockCode, setLockCode } from "../lockActions";

type Mode = "idle" | "edit" | "clear";

export default function LockCodeForm({ hasLockCode }: { hasLockCode: boolean }) {
  const [mode, setMode] = useState<Mode>("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setMode("idle");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const formData = new FormData(e.currentTarget);
      if (mode === "clear") await clearLockCode(formData);
      else await setLockCode(formData);
      setMode("idle");
    } catch (err) {
      setError(actionErrorMessage(err, mode === "clear" ? "Uitschakelen mislukt." : "Opslaan mislukt."));
    } finally {
      setBusy(false);
    }
  }

  const currentField = hasLockCode && (
    <Input
      label="Huidige code"
      type="password"
      inputMode="numeric"
      name="current"
      autoComplete="off"
      pattern="[0-9]*"
      required
    />
  );

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Toegangscode</h2>
      <p className="mb-4 text-xs text-muted">
        Optioneel: een vergrendelscherm dat verschijnt na 10 minuten niets doen — handig als het
        scherm ergens toegankelijk ligt. Je blijft gewoon ingelogd, alleen het scherm wordt geblokkeerd
        tot je de code opnieuw invult. Een nieuwe code bestaat uit minstens 6 cijfers. Om de code te
        wijzigen of uit te zetten vragen we eerst je huidige code.
      </p>

      {mode === "idle" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-foreground">
            {hasLockCode ? "Toegangscode is ingesteld." : "Nog geen toegangscode ingesteld."}
          </span>
          <button
            type="button"
            onClick={() => setMode("edit")}
            className="text-xs text-[var(--huis-accent)] hover:underline"
          >
            {hasLockCode ? "Wijzigen" : "Instellen"}
          </button>
          {hasLockCode && (
            <button
              type="button"
              onClick={() => setMode("clear")}
              className="text-xs text-muted hover:text-danger"
            >
              Uitschakelen
            </button>
          )}
        </div>
      )}

      {mode !== "idle" && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          {currentField}
          {mode === "edit" && (
            <>
              <Input
                label="Nieuwe code"
                type="password"
                inputMode="numeric"
                name="code"
                autoComplete="off"
                minLength={6}
                pattern="[0-9]*"
                required
              />
              <Input
                label="Bevestig code"
                type="password"
                inputMode="numeric"
                name="confirm"
                autoComplete="off"
                minLength={6}
                pattern="[0-9]*"
                required
              />
            </>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy} className="sm:w-fit">
              {busy ? "Bezig…" : mode === "clear" ? "Uitschakelen" : "Opslaan"}
            </Button>
            <button
              type="button"
              onClick={close}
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
