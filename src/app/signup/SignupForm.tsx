"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { signUp } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import PasswordInput from "@/components/ui/PasswordInput";

export default function SignupForm({ inviteOnly = false }: { inviteOnly?: boolean }) {
  const [state, formAction, pending] = useActionState(signUp, undefined);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[var(--color-sidebar-bg)] px-4">
      <ThemeToggle className="absolute top-4 right-4 text-gray-200 hover:bg-white/10" />

      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-xl">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-10 w-auto rounded-lg" />
        <h1 className="sr-only">Account maken</h1>
        <p className="mt-1 mb-6 text-sm text-muted">
          {inviteOnly
            ? "Stekkie is alleen toegankelijk voor genodigden. Gebruik het e-mailadres waarmee je bent uitgenodigd."
            : "Maak een gratis account aan."}
        </p>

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
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              Wachtwoord
            </label>
            <PasswordInput
              id="password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
            />
            <p className="text-xs text-muted">Minimaal 8 tekens.</p>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="confirm_password" className="text-sm font-medium text-foreground">
              Wachtwoord bevestigen
            </label>
            <PasswordInput
              id="confirm_password"
              name="confirm_password"
              required
              minLength={8}
              autoComplete="new-password"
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
            {pending ? "Bezig..." : "Account aanmaken"}
          </button>
          <p className="text-center text-xs text-muted">
            Door een account aan te maken ga je akkoord met de{" "}
            <Link href="/voorwaarden" className="underline hover:text-[var(--huis-accent)]">
              gebruiksvoorwaarden
            </Link>{" "}
            en het{" "}
            <Link href="/privacybeleid" className="underline hover:text-[var(--huis-accent)]">
              privacybeleid
            </Link>
            .
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Heb je al een account?{" "}
          <Link href="/login" className="font-medium text-[var(--huis-accent)] hover:underline">
            Inloggen
          </Link>
        </p>
      </div>
    </div>
  );
}
