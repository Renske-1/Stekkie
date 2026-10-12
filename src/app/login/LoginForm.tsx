"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { login } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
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

export default function LoginForm({ signupsOpen }: { signupsOpen: boolean }) {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[var(--color-sidebar-bg)] px-4">
      <ThemeToggle className="absolute top-4 right-4 text-gray-200 hover:bg-white/10" />

      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-xl">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-10 w-auto rounded-lg" />
        <h1 className="sr-only">Inloggen</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Log in om verder te gaan.</p>

        <Suspense fallback={null}>
          <ConfirmFailedNotice />
        </Suspense>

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
            className="mt-2 rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Bezig..." : "Inloggen"}
          </button>
        </form>

        {signupsOpen ? (
          <p className="mt-6 text-center text-sm text-muted">
            Nog geen account?{" "}
            <Link href="/signup" className="font-medium text-[var(--huis-accent)] hover:underline">
              Registreren
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-center text-xs text-muted">
            Stekkie is op dit moment alleen toegankelijk voor genodigden.{" "}
            <Link href="/signup" className="font-medium text-[var(--huis-accent)] hover:underline">
              Uitgenodigd? Maak je account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
