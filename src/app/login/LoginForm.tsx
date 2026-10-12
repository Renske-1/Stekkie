"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { login } from "@/app/actions/auth";
import AuthShell from "@/components/AuthShell";
import PasswordInput from "@/components/ui/PasswordInput";

function ConfirmFailedNotice() {
  const searchParams = useSearchParams();
  const confirmFailed = searchParams.get("error") === "confirm_failed";

  if (!confirmFailed) return null;

  return (
    <p className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">
      Deze link is ongeldig of verlopen. Vraag eventueel een nieuwe aan.
    </p>
  );
}

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <AuthShell>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Welkom terug</h1>
        <p className="mt-1.5 mb-8 text-sm text-muted">Log in om verder te gaan.</p>

        <Suspense fallback={null}>
          <ConfirmFailedNotice />
        </Suspense>

        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="text-sm font-medium text-foreground">
              E-mailadres of gebruikersnaam
            </label>
            <input
              id="email"
              name="email"
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Wachtwoord
              </label>
              <Link
                href="/forgot-wachtwoord"
                className="text-xs text-muted hover:text-[var(--huis-accent)]"
              >
                Wachtwoord vergeten?
              </Link>
            </div>
            <PasswordInput
              id="password"
              name="password"
              required
              autoComplete="current-password"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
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
            {pending ? "Bezig..." : "Inloggen"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-muted">Stekkie is alleen toegankelijk op uitnodiging.</p>
      </div>
    </AuthShell>
  );
}
