"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import type { Reminder } from "@/lib/notifications";
import { updateTaskStatus } from "@/app/dashboard/planning/actions";
import { markMaintenanceDoneToday } from "@/app/dashboard/onderhoud/actions";
import { markNotificationSeen, markNotificationUnseen } from "./actions";

function MeldingRow({
  reminder,
  seen,
  onToggleSeen,
}: {
  reminder: Reminder;
  seen: boolean;
  onToggleSeen: (id: string, seen: boolean) => Promise<void>;
}) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState<"seen" | "done" | null>(null);

  async function handleToggleSeen() {
    setBusy("seen");
    try {
      await onToggleSeen(reminder.id, !seen);
    } catch (err) {
      showToast(actionErrorMessage(err, "Bijwerken mislukt."), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleDone() {
    if (!reminder.kind || !reminder.entityId) return;
    setBusy("done");
    try {
      if (reminder.kind === "planning") await updateTaskStatus(reminder.entityId, "klaar");
      else if (reminder.kind === "onderhoud") await markMaintenanceDoneToday(reminder.entityId);
      showToast("Gemarkeerd als gereed.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Gereed melden mislukt."), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <Link href={reminder.href} className="min-w-0 flex-1 text-sm text-foreground hover:text-[var(--huis-accent)] hover:underline">
        {reminder.message}
      </Link>
      {reminder.kind && (
        <button
          type="button"
          onClick={handleDone}
          disabled={busy !== null}
          className="shrink-0 text-xs text-muted hover:text-[var(--huis-accent)] disabled:opacity-60"
        >
          {busy === "done" ? "Bezig…" : "Gereed"}
        </button>
      )}
      <button
        type="button"
        onClick={handleToggleSeen}
        disabled={busy !== null}
        className="shrink-0 text-xs text-muted hover:text-[var(--huis-accent)] disabled:opacity-60"
      >
        {busy === "seen" ? "Bezig…" : seen ? "Markeer als ongezien" : "Gezien"}
      </button>
    </div>
  );
}

export default function MeldingenList({
  reminders,
  seenIds,
}: {
  reminders: Reminder[];
  seenIds: string[];
}) {
  const [seen, setSeen] = useState<Set<string>>(new Set(seenIds));

  async function toggleSeen(id: string, willBeSeen: boolean) {
    if (willBeSeen) await markNotificationSeen(id);
    else await markNotificationUnseen(id);
    setSeen((prev) => {
      const next = new Set(prev);
      if (willBeSeen) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const nieuw = reminders.filter((r) => !seen.has(r.id));
  const gezien = reminders.filter((r) => seen.has(r.id));

  if (reminders.length === 0) {
    return <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">Geen meldingen op dit moment.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-surface shadow-sm">
        {nieuw.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">Geen nieuwe meldingen — alles is gezien.</p>
        ) : (
          <div className="divide-y divide-border">
            {nieuw.map((r) => (
              <MeldingRow key={r.id} reminder={r} seen={false} onToggleSeen={toggleSeen} />
            ))}
          </div>
        )}
      </div>

      {gezien.length > 0 && (
        <CollapsibleSection id="meldingen-gezien" title={`Eerder gezien (${gezien.length})`} defaultCollapsed>
          <div className="rounded-xl bg-surface shadow-sm">
            <div className="divide-y divide-border">
              {gezien.map((r) => (
                <MeldingRow key={r.id} reminder={r} seen onToggleSeen={toggleSeen} />
              ))}
            </div>
          </div>
        </CollapsibleSection>
      )}
    </div>
  );
}
