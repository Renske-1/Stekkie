"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { addInvite, removeInvite } from "./actions";

export default function InvitesForm({ invites }: { invites: { email: string; invited_at: string }[] }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);
    try {
      await addInvite(new FormData(form));
      form.reset();
      showToast("Uitnodiging toegevoegd.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Opslaan mislukt.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="text-sm font-medium text-foreground">Uitgenodigde e-mailadressen</h2>
      <p className="mt-1 text-xs text-muted">
        Alleen deze mensen kunnen zich registreren terwijl registratie dicht staat. Stuur ze zelf de link{" "}
        <span className="font-medium text-foreground">onsstekkie.vercel.app/signup</span> en laat ze dit
        e-mailadres gebruiken.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-72">
          <Input label="E-mailadres" type="email" name="email" required autoComplete="off" />
        </div>
        <Button type="submit" disabled={saving} className="sm:w-fit">
          {saving ? "Bezig…" : "Uitnodigen"}
        </Button>
      </form>

      {invites.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Nog niemand uitgenodigd.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {invites.map((invite) => (
            <li key={invite.email} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 truncate text-foreground">{invite.email}</span>
              <ConfirmDeleteButton
                action={removeInvite.bind(null, invite.email)}
                label="Intrekken"
                confirmText="Uitnodiging intrekken? Een bestaand account blijft gewoon werken."
                className="shrink-0 text-xs text-muted hover:text-danger"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
