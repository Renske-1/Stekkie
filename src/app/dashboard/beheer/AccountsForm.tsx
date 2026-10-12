"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { formatDate } from "@/lib/format";
import type { AccountSummary } from "@/lib/accounts";
import { createAccount, resetAccountPassword, type NewCredentials } from "./accountActions";

const LOGIN_URL = "https://onsstekkie.vercel.app/login";

function credentialsMessage({ email, password }: NewCredentials) {
  return `Hoi! Je kunt inloggen op Stekkie via ${LOGIN_URL}\nE-mailadres: ${email}\nTijdelijk wachtwoord: ${password}\nKies na het inloggen een eigen wachtwoord via Beheer > Wachtwoord.`;
}

export default function AccountsForm({ accounts }: { accounts: AccountSummary[] }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<NewCredentials | null>(null);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);
    try {
      setCredentials(await createAccount(new FormData(form)));
      form.reset();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Aanmaken mislukt.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset(account: AccountSummary) {
    if (!window.confirm(`Nieuw tijdelijk wachtwoord voor ${account.email}? Het oude werkt dan niet meer.`)) return;
    setResettingId(account.id);
    try {
      setCredentials(await resetAccountPassword(account.id));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Wijzigen mislukt.", "error");
    } finally {
      setResettingId(null);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Gekopieerd.");
    } catch {
      showToast("Kopiëren lukt niet op dit apparaat.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-medium text-foreground">Iemand toegang geven</h2>
        <p className="mt-1 text-xs text-muted">
          Vul het e-mailadres in. Het account wordt direct voor diegene aangemaakt met een tijdelijk wachtwoord dat
          je zelf doorgeeft. Stekkie stuurt hier geen e-mail bij.
        </p>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-72">
            <Input label="E-mailadres" type="email" name="email" required autoComplete="off" />
          </div>
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Account aanmaken"}
          </Button>
        </form>
      </div>

      {credentials && (
        <div role="status" className="rounded-xl border border-[var(--huis-accent)] bg-accent/10 p-5">
          <h2 className="text-sm font-medium text-foreground">Inloggegevens voor {credentials.email}</h2>
          <p className="mt-1 text-xs text-muted">
            Het wachtwoord is alleen nu zichtbaar. Kopieer het bericht en stuur het door.
          </p>
          <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-surface p-3 text-sm text-foreground">
            {credentialsMessage(credentials)}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={() => copy(credentialsMessage(credentials))}>
              Kopieer bericht
            </Button>
            <a
              href={`mailto:${credentials.email}?subject=${encodeURIComponent("Je toegang tot Stekkie")}&body=${encodeURIComponent(credentialsMessage(credentials))}`}
              className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-black/5"
            >
              Mail
            </a>
            <button
              type="button"
              onClick={() => setCredentials(null)}
              className="rounded-lg px-4 py-2 text-sm text-muted hover:bg-black/5"
            >
              Verbergen
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-medium text-foreground">Accounts ({accounts.length})</h2>
        <ul className="mt-3 divide-y divide-border">
          {accounts.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate text-foreground">
                  {account.email}
                  {account.isYou && <span className="ml-2 text-xs text-muted">(jij)</span>}
                </p>
                <p className="text-xs text-muted">
                  Aangemaakt {formatDate(account.createdAt)} ·{" "}
                  {account.lastSignInAt ? `laatst ingelogd ${formatDate(account.lastSignInAt)}` : "nog niet ingelogd"}
                </p>
              </div>
              {!account.isYou && (
                <button
                  type="button"
                  disabled={resettingId === account.id}
                  onClick={() => handleReset(account)}
                  className="shrink-0 text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                >
                  Nieuw wachtwoord
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
