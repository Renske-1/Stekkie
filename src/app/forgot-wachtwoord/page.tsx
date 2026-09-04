"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";

export default function ForgotWachtwoordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--huis-donker)] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Wachtwoord vergeten</h1>
        <p className="mt-1 mb-6 text-sm text-gray-500">
          Vul je e-mailadres in, dan sturen we je een link om een nieuw wachtwoord in te stellen.
        </p>

        {state?.message ? (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-[var(--huis-groen)]">
            {state.message}
          </p>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">
                E-mailadres
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-2 rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "Bezig..." : "Verstuur link"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link href="/login" className="font-medium text-[var(--huis-accent)] hover:underline">
            Terug naar inloggen
          </Link>
        </p>
      </div>
    </div>
  );
}
