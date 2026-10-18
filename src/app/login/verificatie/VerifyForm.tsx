"use client";

import { useActionState } from "react";
import { logout } from "@/app/actions/auth";
import { verifyLoginCode } from "@/app/actions/mfa";

export default function VerifyForm() {
  const [state, formAction, pending] = useActionState(verifyLoginCode, undefined);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Nog één stap</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Open je authenticator-app en vul de code van 6 cijfers in voor Stekkie.</p>

      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="code" className="text-sm font-medium text-foreground">
            Code uit je app
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            required
            autoFocus
            className="rounded-lg border border-border bg-surface px-3 py-3 text-center text-2xl tracking-[0.4em] focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
          />
        </div>

        {state?.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-xl bg-gradient-to-b from-accent to-accent-dark px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:shadow-md hover:brightness-105 disabled:opacity-60"
        >
          {pending ? "Bezig..." : "Doorgaan"}
        </button>
      </form>

      <form action={logout} className="mt-6 text-center">
        <button type="submit" className="text-xs text-muted hover:text-[var(--huis-accent)]">
          Toch niet, uitloggen
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-muted">Telefoon kwijt of geen code meer? Vraag de beheerder van Stekkie om je tweestapsverificatie te resetten.</p>
    </div>
  );
}
