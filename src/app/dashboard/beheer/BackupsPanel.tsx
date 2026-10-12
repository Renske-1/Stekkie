"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import type { BackupFile } from "@/lib/backup";
import { createBackupNow, getBackupUrl } from "./backupActions";

const dateTime = new Intl.DateTimeFormat("nl-NL", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Amsterdam",
});

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function BackupsPanel({ backups }: { backups: BackupFile[] }) {
  const { showToast } = useToast();
  const [creating, setCreating] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  async function handleCreate() {
    setCreating(true);
    try {
      const result = await createBackupNow();
      showToast(
        result.errors.length > 0
          ? `Back-up gemaakt, maar ${result.errors.length} tabel(len) ontbraken.`
          : `Back-up gemaakt (${result.rows} rijen).`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Back-up mislukt.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDownload(name: string) {
    setDownloading(name);
    try {
      window.location.assign(await getBackupUrl(name));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Download mislukt.", "error");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-medium text-foreground">Back-ups van alle gegevens</h2>
        <p className="mt-1 text-xs text-muted">
          Elke zondagnacht wordt automatisch een back-up gemaakt van alle gegevens (budget, kosten, planning, enzovoort
          van alle accounts). De laatste 12 blijven bewaard. De foto&apos;s en documenten zelf zitten er niet in, alleen
          wat erover is vastgelegd.
        </p>
        <p className="mt-2 text-xs text-muted">
          Staan de back-ups alleen in Supabase, dan zijn ze weg als dat project verdwijnt. Download daarom af en toe
          een kopie en bewaar die ergens anders.
        </p>
        <Button type="button" onClick={handleCreate} disabled={creating} className="mt-4">
          {creating ? "Bezig…" : "Nu een back-up maken"}
        </Button>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-medium text-foreground">Bewaarde back-ups ({backups.length})</h2>
        {backups.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nog geen back-ups.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {backups.map((backup) => (
              <li key={backup.name} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-foreground">{backup.createdAt ? dateTime.format(new Date(backup.createdAt)) : backup.name}</p>
                  <p className="text-xs text-muted">{formatSize(backup.bytes)}</p>
                </div>
                <button
                  type="button"
                  disabled={downloading === backup.name}
                  onClick={() => handleDownload(backup.name)}
                  className="shrink-0 text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                >
                  Downloaden
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
