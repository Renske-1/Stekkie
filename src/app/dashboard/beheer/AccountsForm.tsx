"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { formatDate } from "@/lib/format";
import type { AccountSummary } from "@/lib/accounts";
import {
  createAccount,
  deleteAccount,
  linkPartner,
  resetAccountMfa,
  resetAccountPassword,
  setAccountBlocked,
  unlinkPartner,
  updateAccountEmail,
  type NewCredentials,
} from "./accountActions";

const LOGIN_URL = "https://onsstekkie.vercel.app/login";

function credentialsMessage({ email, password }: NewCredentials) {
  return `Hoi! Je kunt inloggen op Stekkie via ${LOGIN_URL}\nE-mailadres: ${email}\nTijdelijk wachtwoord: ${password}\nKies na het inloggen een eigen wachtwoord via Instellingen > Wachtwoord.`;
}

type Dialog = { kind: "email" | "delete" | "link"; account: AccountSummary } | null;

export default function AccountsForm({ accounts }: { accounts: AccountSummary[] }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<NewCredentials | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  function openDialog(next: Dialog) {
    setDialogError(null);
    setDialog(next);
  }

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
    setBusyId(account.id);
    try {
      setCredentials(await resetAccountPassword(account.id));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Wijzigen mislukt.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetMfa(account: AccountSummary) {
    if (!window.confirm(`Tweestapsverificatie van ${account.email} resetten? Inloggen kan dan weer alleen met het wachtwoord, tot die persoon het opnieuw instelt.`)) return;
    setBusyId(account.id);
    try {
      await resetAccountMfa(account.id);
      showToast("Tweestapsverificatie is gereset.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Resetten mislukt.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleBlock(account: AccountSummary) {
    const next = !account.blocked;
    if (next && !window.confirm(`${account.email} blokkeren? Diegene kan dan niet meer inloggen. Niets wordt verwijderd.`)) {
      return;
    }
    setBusyId(account.id);
    try {
      await setAccountBlocked(account.id, next);
      showToast(next ? "Account geblokkeerd." : "Account weer actief.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Wijzigen mislukt.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleEmail(e: React.FormEvent<HTMLFormElement>, account: AccountSummary) {
    e.preventDefault();
    setDialogError(null);
    setBusyId(account.id);
    try {
      await updateAccountEmail(account.id, new FormData(e.currentTarget));
      setDialog(null);
      showToast("E-mailadres gewijzigd.");
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Wijzigen mislukt.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(e: React.FormEvent<HTMLFormElement>, account: AccountSummary) {
    e.preventDefault();
    setDialogError(null);
    setBusyId(account.id);
    try {
      const typed = String(new FormData(e.currentTarget).get("confirm_email") ?? "");
      await deleteAccount(account.id, typed);
      setDialog(null);
      showToast("Account verwijderd.");
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Verwijderen mislukt.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleLink(e: React.FormEvent<HTMLFormElement>, owner: AccountSummary) {
    e.preventDefault();
    setDialogError(null);
    setBusyId(owner.id);
    try {
      const memberId = String(new FormData(e.currentTarget).get("member_id") ?? "");
      if (!memberId) throw new Error("Kies een account.");
      await linkPartner(memberId, owner.id);
      setDialog(null);
      showToast("Partner gekoppeld.");
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Koppelen mislukt.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnlink(account: AccountSummary) {
    const memberId = account.householdRole === "member" ? account.id : account.partnerId;
    if (!memberId) return;
    const names = `${account.email} en ${account.partnerEmail}`;
    if (!window.confirm(`${names} ontkoppelen? De gedeelde gegevens blijven bij de eigenaar; de partner krijgt weer een eigen, leeg begin.`)) {
      return;
    }
    setBusyId(account.id);
    try {
      await unlinkPartner(memberId);
      showToast("Ontkoppeld.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ontkoppelen mislukt.", "error");
    } finally {
      setBusyId(null);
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

  const freeAccounts = accounts.filter((a) => a.householdRole === "none");
  const linkButton = "text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60";

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-medium text-foreground">Iemand toegang geven</h2>
        <p className="mt-1 text-xs text-muted">
          Vul het e-mailadres in. Het account wordt direct voor diegene aangemaakt met een tijdelijk wachtwoord dat
          je zelf doorgeeft. Stekkie stuurt hier geen e-mail bij.
        </p>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="sm:w-72">
            <Input label="E-mailadres" type="email" name="email" required autoComplete="off" />
          </div>
          <div className="sm:w-72">
            <Select label="Huishouden" name="partner_of" defaultValue="">
              <option value="">Eigen huishouden</option>
              {freeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  Partner van {a.email}
                </option>
              ))}
            </Select>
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
            <li key={account.id} className="flex flex-col gap-2 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate text-foreground">
                  {account.email}
                  {account.isYou && <span className="ml-2 text-xs text-muted">(jij)</span>}
                  {account.blocked && (
                    <span className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">Geblokkeerd</span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  Aangemaakt {formatDate(account.createdAt)} ·{" "}
                  {account.lastSignInAt ? `laatst ingelogd ${formatDate(account.lastSignInAt)}` : "nog niet ingelogd"}
                </p>
                {account.householdRole === "member" && (
                  <p className="text-xs text-muted">Partner van {account.partnerEmail}: ziet en bewerkt dezelfde gegevens.</p>
                )}
                {account.householdRole === "owner" && (
                  <p className="text-xs text-muted">Deelt het huishouden met {account.partnerEmail}.</p>
                )}
              </div>
              {account.isYou && (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {account.householdRole === "none" && freeAccounts.some((a) => !a.isYou) && (
                    <button type="button" onClick={() => openDialog({ kind: "link", account })} className={linkButton}>
                      Partner koppelen
                    </button>
                  )}
                  {account.householdRole !== "none" && (
                    <button type="button" disabled={busyId === account.id} onClick={() => handleUnlink(account)} className={linkButton}>
                      Partner ontkoppelen
                    </button>
                  )}
                </div>
              )}
              {!account.isYou && (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <button type="button" disabled={busyId === account.id} onClick={() => handleReset(account)} className={linkButton}>
                    Nieuw wachtwoord
                  </button>
                  <button type="button" disabled={busyId === account.id} onClick={() => handleResetMfa(account)} className={linkButton}>
                    Tweestaps resetten
                  </button>
                  <button type="button" disabled={busyId === account.id} onClick={() => openDialog({ kind: "email", account })} className={linkButton}>
                    E-mailadres wijzigen
                  </button>
                  {account.householdRole === "none" && freeAccounts.some((a) => a.id !== account.id && !a.isYou) && (
                    <button type="button" onClick={() => openDialog({ kind: "link", account })} className={linkButton}>
                      Partner koppelen
                    </button>
                  )}
                  {account.householdRole !== "none" && (
                    <button type="button" disabled={busyId === account.id} onClick={() => handleUnlink(account)} className={linkButton}>
                      Ontkoppelen
                    </button>
                  )}
                  <button type="button" disabled={busyId === account.id} onClick={() => handleBlock(account)} className={linkButton}>
                    {account.blocked ? "Deblokkeren" : "Blokkeren"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === account.id}
                    onClick={() => openDialog({ kind: "delete", account })}
                    className="text-xs text-muted hover:text-danger disabled:opacity-60"
                  >
                    Verwijderen
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <EditDialog
        open={dialog?.kind === "email"}
        onClose={() => setDialog(null)}
        title="E-mailadres wijzigen"
      >
        {dialog?.kind === "email" && (
          <form onSubmit={(e) => handleEmail(e, dialog.account)} className="flex flex-col gap-4">
            <p className="text-xs text-muted">
              Nu: {dialog.account.email}. Het nieuwe adres is direct actief; er wordt geen bevestigingsmail verstuurd.
            </p>
            <Input label="Nieuw e-mailadres" type="email" name="email" required defaultValue={dialog.account.email} />
            {dialogError && <p role="alert" className="text-xs text-danger">{dialogError}</p>}
            <Button type="submit" disabled={busyId === dialog.account.id} className="w-fit">
              Opslaan
            </Button>
          </form>
        )}
      </EditDialog>

      <EditDialog open={dialog?.kind === "link"} onClose={() => setDialog(null)} title="Partner koppelen">
        {dialog?.kind === "link" && (
          <form onSubmit={(e) => handleLink(e, dialog.account)} className="flex flex-col gap-4">
            <p className="text-xs text-muted">
              De gekozen partner gebruikt voortaan dezelfde gegevens als {dialog.account.email}: budget, kosten,
              documenten, alles. Maximaal 2 personen per huishouden. De eigen gegevens van de partner zijn verborgen
              zolang de koppeling bestaat en komen terug als je ontkoppelt.
            </p>
            <Select label="Wie wordt de partner?" name="member_id" defaultValue="" required>
              <option value="" disabled>
                Kies een account…
              </option>
              {freeAccounts
                .filter((a) => a.id !== dialog.account.id && !a.isYou)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.email}
                  </option>
                ))}
            </Select>
            {dialogError && <p role="alert" className="text-xs text-danger">{dialogError}</p>}
            <Button type="submit" disabled={busyId === dialog.account.id} className="w-fit">
              Koppelen
            </Button>
          </form>
        )}
      </EditDialog>

      <EditDialog open={dialog?.kind === "delete"} onClose={() => setDialog(null)} title="Account verwijderen">
        {dialog?.kind === "delete" && (
          <form onSubmit={(e) => handleDelete(e, dialog.account)} className="flex flex-col gap-4">
            <p className="text-sm text-foreground">
              Hiermee verwijder je <span className="font-medium">{dialog.account.email}</span> definitief, met alle
              gegevens, foto&apos;s en documenten. Dit kan niet ongedaan worden gemaakt.
            </p>
            <Input
              label="Typ het e-mailadres ter bevestiging"
              type="email"
              name="confirm_email"
              required
              autoComplete="off"
              placeholder={dialog.account.email}
            />
            {dialogError && <p role="alert" className="text-xs text-danger">{dialogError}</p>}
            <Button type="submit" variant="danger" disabled={busyId === dialog.account.id} className="w-fit">
              {busyId === dialog.account.id ? "Bezig…" : "Definitief verwijderen"}
            </Button>
          </form>
        )}
      </EditDialog>
    </div>
  );
}
