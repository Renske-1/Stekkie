"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import AuthShell from "@/components/AuthShell";

export default function ForgotWachtwoordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <AuthShell>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Wachtwoord vergeten</h1>
        <p className="mt-1.5 mb-8 text-sm text-muted">
          Vul je e-mailadres in, dan sturen we je een link om een nieuw wachtwoord in te stellen.
        </p>

        {state?.message ? (
          <p className="rounded-xl bg-accent/10 p-4 text-sm text-[var(--huis-accent-dark)]">
            {state.message}
          </p>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                E-mailadres
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 rounded-xl bg-gradient-to-b from-accent to-accent-dark px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:shadow-md hover:brightness-105 disabled:opacity-60"
            >
              {pending ? "Bezig..." : "Verstuur link"}
            </button>
          </form>
        )}

        <p className="mt-8 text-center text-sm text-muted">
          <Link href="/login" className="font-medium text-[var(--huis-accent)] hover:underline">
            Terug naar inloggen
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
