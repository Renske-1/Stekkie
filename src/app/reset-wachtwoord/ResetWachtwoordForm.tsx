"use client";

import { useActionState } from "react";
import { updatePassword } from "@/app/actions/auth";
import PasswordInput from "@/components/ui/PasswordInput";

export default function ResetWachtwoordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-foreground">
          Nieuw wachtwoord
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
          Bevestig wachtwoord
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

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-xl bg-gradient-to-b from-accent to-accent-dark px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:shadow-md hover:brightness-105 disabled:opacity-60"
      >
        {pending ? "Bezig..." : "Wachtwoord opslaan"}
      </button>
    </form>
  );
}
