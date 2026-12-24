"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import Input from "@/components/ui/Input";
import { addFeed, removeFeed } from "./actions";

export type FeedSummary = { id: string; name: string; provider: string };

export default function AgendaFeeds({ feeds }: { feeds: FeedSummary[] }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = e.currentTarget;
    try {
      await addFeed(new FormData(form));
      form.reset();
      showToast("Agenda gekoppeld.");
    } catch (err) {
      setError(actionErrorMessage(err, "Koppelen mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="text-xs text-muted">
        Toon afspraken uit een andere agenda (bijvoorbeeld je werkagenda of die van de kinderen) naast die van Stekkie. Ze
        staan in grijs in de agenda en zijn alleen te lezen. Wijzigingen verschijnen binnen ongeveer 15 minuten.
      </p>

      {feeds.length > 0 && (
        <ul className="divide-y divide-border">
          {feeds.map((feed) => (
            <li key={feed.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate text-foreground">
                {feed.name} <span className="text-xs text-muted">· {feed.provider}</span>
              </span>
              <ConfirmDeleteButton
                action={removeFeed.bind(null, feed.id)}
                label="Ontkoppelen"
                confirmText="Deze agenda niet meer tonen?"
                className="shrink-0 text-xs text-muted hover:text-danger"
              />
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Naam" name="name" required maxLength={60} placeholder="Bijv. Werk Tom" />
          <div className="sm:col-span-2">
            <Input label="Agenda-link" name="url" required autoComplete="off" placeholder="webcal://… of https://…" />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={saving} className="w-fit">
          {saving ? "Even controleren…" : "Agenda koppelen"}
        </Button>
      </form>

      <div className="text-xs text-muted">
        <p className="font-medium text-foreground">Waar vind ik de link?</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>
            <strong>iCloud:</strong> Agenda-app → tik op het (i) naast de agenda → zet <em>Openbare agenda</em> aan → <em>Deel link</em>.
            Let op: iedereen met die link kan de agenda zien.
          </li>
          <li>
            <strong>Google Agenda:</strong> op de computer, Instellingen van die agenda → <em>Geheim adres in iCal-indeling</em>.
          </li>
          <li>
            <strong>Outlook:</strong> Instellingen → Agenda → Gedeelde agenda&apos;s → <em>Een agenda publiceren</em> → ICS-link.
          </li>
        </ul>
        <p className="mt-2">
          De link is geheim en wordt opgeslagen in Stekkie (alleen zichtbaar voor jullie huishouden). Ondersteund: iCloud,
          Google Agenda, Outlook en het rooster van het kantineportaal.
        </p>
      </div>
    </div>
  );
}
