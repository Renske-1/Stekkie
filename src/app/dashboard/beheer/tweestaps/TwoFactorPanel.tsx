"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { confirmMfaEnroll, disableMfa, startMfaEnroll, type MfaEnrollment } from "@/app/actions/mfa";

const card = "rounded-xl bg-surface p-5 shadow-sm";

export default function TwoFactorPanel({ factorId }: { factorId: string | null }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingOff, setConfirmingOff] = useState(false);

  async function handleStart() {
    setBusy(true);
    setError(null);
    try {
      setEnrollment(await startMfaEnroll());
    } catch (err) {
      setError(actionErrorMessage(err, "Instellen mislukt."));
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enrollment) return;
    const code = String(new FormData(e.currentTarget).get("code") ?? "");
    setBusy(true);
    setError(null);
    try {
      await confirmMfaEnroll(enrollment.factorId, code);
      setEnrollment(null);
      showToast("Tweestapsverificatie staat aan.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Controleren mislukt."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    if (!factorId) return;
    setBusy(true);
    setError(null);
    try {
      await disableMfa(factorId);
      setConfirmingOff(false);
      showToast("Tweestapsverificatie staat uit.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Uitzetten mislukt."));
    } finally {
      setBusy(false);
    }
  }

  if (factorId) {
    return (
      <div className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-[var(--huis-groen)]">Staat aan</span>
          <p className="text-sm text-foreground">Bij het inloggen vragen we naast je wachtwoord om de code uit je app.</p>
        </div>
        <p className="mt-3 text-xs text-muted">
          Nieuwe telefoon? Zet eerst tweestapsverificatie hieronder uit en daarna weer aan, en scan de nieuwe QR-code.
        </p>
        <div className="mt-4">
          {confirmingOff ? (
            <span className="inline-flex flex-wrap items-center gap-3 text-xs">
              <span className="text-muted">Je account is dan alleen met een wachtwoord beschermd. Zeker weten?</span>
              <button type="button" onClick={handleDisable} disabled={busy} className="font-medium text-danger hover:underline disabled:opacity-60">
                {busy ? "Bezig…" : "Ja, uitzetten"}
              </button>
              <button type="button" onClick={() => setConfirmingOff(false)} disabled={busy} className="text-muted hover:underline">
                Annuleren
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmingOff(true)} className="text-xs text-muted hover:text-danger">
              Uitzetten
            </button>
          )}
        </div>
        {error && <p className="mt-3 text-xs text-danger">{error}</p>}
      </div>
    );
  }

  if (enrollment) {
    return (
      <div className={`${card} flex flex-col gap-5`}>
        <div>
          <h2 className="text-sm font-medium text-foreground">1. Scan de QR-code met een authenticator-app</h2>
          <p className="mt-1 text-xs text-muted">
            Bijvoorbeeld Google Authenticator, Microsoft Authenticator of een wachtwoordmanager zoals 1Password. Kies in de app voor &quot;account toevoegen&quot; en scan deze code.
          </p>
          <div className="mt-3 flex w-fit rounded-xl bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={enrollment.qr} alt="QR-code voor je authenticator-app" width={180} height={180} />
          </div>
          <p className="mt-3 text-xs text-muted">Lukt scannen niet? Typ deze sleutel over in de app:</p>
          <p className="mt-1 select-all break-all rounded-lg bg-black/5 px-3 py-2 font-mono text-sm text-foreground">{enrollment.secret}</p>
          <p className="mt-2 text-xs text-muted">
            Bewaar deze sleutel ook veilig, bijvoorbeeld in je wachtwoordmanager. Met de sleutel kun je de code later op een nieuwe telefoon weer instellen.
          </p>
        </div>

        <form onSubmit={handleConfirm} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <Input label="2. Vul de code van 6 cijfers uit de app in" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Bezig…" : "Aanzetten"}
            </Button>
            <button type="button" onClick={() => { setEnrollment(null); setError(null); }} disabled={busy} className="rounded-full border border-border px-4 py-2 text-sm text-muted hover:bg-black/5">
              Annuleren
            </button>
          </div>
        </form>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div className={card}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-medium text-yellow-700">Staat uit</span>
        <p className="text-sm text-foreground">Je account is nu alleen met een wachtwoord beschermd.</p>
      </div>
      <p className="mt-3 text-xs text-muted">
        Met tweestapsverificatie heeft iemand die jouw wachtwoord weet of raadt nog steeds niets aan je gegevens, want de code staat alleen op jouw telefoon. Dat is extra belangrijk omdat hier ook BSN, IBAN en medische gegevens in kunnen staan.
      </p>
      <div className="mt-4">
        <Button type="button" onClick={handleStart} disabled={busy}>
          {busy ? "Bezig…" : "Instellen"}
        </Button>
      </div>
      {error && <p className="mt-3 text-xs text-danger">{error}</p>}
    </div>
  );
}
