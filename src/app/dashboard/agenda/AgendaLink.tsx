"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { createAgendaLink, removeAgendaLink } from "./actions";

export default function AgendaLink({ token }: { token: string | null }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  // Vaste basis-URL (zelfde op server en in de browser, dus geen verschil bij het laden van de pagina).
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://onsstekkie.vercel.app").replace(/\/$/, "");
  const url = token ? `${origin}/api/agenda/${token}.ics` : null;
  const webcal = url ? url.replace(/^https?:/, "webcal:") : null;

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      showToast(done);
    } catch (err) {
      showToast(actionErrorMessage(err, "Mislukt."), "error");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link gekopieerd.");
    } catch {
      showToast("Kopiëren lukt niet op dit apparaat.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="text-xs text-muted">
        Zet de Stekkie-agenda ook in de agenda op je telefoon of computer. Je maakt een geheime link en voegt die één keer
        toe als <strong>agenda-abonnement</strong>; nieuwe en gewijzigde afspraken verschijnen daarna vanzelf (iCloud en
        Outlook binnen ongeveer een uur, Google kan tot een dag duren). Het werkt één kant op: wijzigen doe je in Stekkie.
      </p>

      {!token ? (
        <Button type="button" disabled={busy} onClick={() => run(createAgendaLink, "Agenda-link gemaakt.")} className="w-fit">
          {busy ? "Bezig…" : "Link maken"}
        </Button>
      ) : (
        <>
          <div className="rounded-lg bg-black/5 p-3">
            <p className="break-all text-xs text-foreground">{url ?? "…"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={copy}>
              Kopieer link
            </Button>
            {webcal && (
              <a
                href={webcal}
                className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-black/5"
              >
                Openen in agenda-app
              </a>
            )}
          </div>

          <div className="text-xs text-muted">
            <p className="font-medium text-foreground">Zo voeg je hem toe:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <strong>iPhone/iCloud:</strong> tik op &quot;Openen in agenda-app&quot; en kies <em>Abonneer</em>. Lukt dat niet:
                Instellingen → Agenda → Accounts → Nieuw account → Overig → Agenda-abonnement toevoegen, en plak de link.
              </li>
              <li>
                <strong>Google Agenda:</strong> op de computer, naast &quot;Andere agenda&apos;s&quot; op + → <em>Via URL</em>, plak de link.
              </li>
              <li>
                <strong>Outlook:</strong> Agenda toevoegen → <em>Abonneren via internet</em>, plak de link.
              </li>
            </ul>
            <p className="mt-2">
              Deel de link alleen met mensen die de agenda mogen zien: wie hem heeft, kan alle afspraken lezen.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Nieuwe link maken? De oude link werkt dan niet meer en je moet hem overal opnieuw toevoegen.")) {
                  void run(createAgendaLink, "Nieuwe link gemaakt.");
                }
              }}
              className="text-[var(--huis-accent)] hover:underline disabled:opacity-60"
            >
              Nieuwe link maken
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Link uitzetten? Agenda-abonnementen krijgen dan geen afspraken meer.")) {
                  void run(removeAgendaLink, "Link uitgezet.");
                }
              }}
              className="text-muted hover:text-danger disabled:opacity-60"
            >
              Link uitzetten
            </button>
          </div>
        </>
      )}
    </div>
  );
}
