"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import type { BackupFile } from "@/lib/backup";
import type { BackupReport } from "@/lib/backupCheck";
import type { RestorePartPreview } from "@/lib/restore";
import { checkBackupAction, createBackupNow, getBackupUrl, previewRestoreAction } from "./backupActions";
import RestoreDialog from "./RestoreDialog";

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
  const [comparing, setComparing] = useState<string | null>(null);
  const [restore, setRestore] = useState<{ backup: BackupFile; parts: RestorePartPreview[] } | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [report, setReport] = useState<{ name: string; result: BackupReport } | null>(null);

  async function handleCheck(name: string) {
    setChecking(name);
    try {
      setReport({ name, result: await checkBackupAction(name) });
    } catch (err) {
      showToast(actionErrorMessage(err, "Controleren mislukt."), "error");
    } finally {
      setChecking(null);
    }
  }

  async function handlePreview(backup: BackupFile) {
    setComparing(backup.name);
    try {
      setRestore({ backup, parts: await previewRestoreAction(backup.name) });
    } catch (err) {
      showToast(actionErrorMessage(err, "Vergelijken mislukt."), "error");
    } finally {
      setComparing(null);
    }
  }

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
      showToast(actionErrorMessage(err, "Back-up mislukt."), "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDownload(name: string) {
    setDownloading(name);
    try {
      window.location.assign(await getBackupUrl(name));
    } catch (err) {
      showToast(actionErrorMessage(err, "Download mislukt."), "error");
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
                <div className="flex flex-wrap justify-end gap-x-4 gap-y-2">
                  <button
                    type="button"
                    disabled={comparing !== null}
                    onClick={() => handlePreview(backup)}
                    className="text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                  >
                    {comparing === backup.name ? "Bezig…" : "Terugzetten"}
                  </button>
                  <button
                    type="button"
                    disabled={checking === backup.name}
                    onClick={() => handleCheck(backup.name)}
                    className="text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                  >
                    {checking === backup.name ? "Bezig…" : "Controleren"}
                  </button>
                  <button
                    type="button"
                    disabled={downloading === backup.name}
                    onClick={() => handleDownload(backup.name)}
                    className="text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                  >
                    Downloaden
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {report && (
        <div className="rounded-xl bg-surface p-5 shadow-sm" role="status">
          <h2 className="text-sm font-medium text-foreground">Controle van de back-up van {report.result.createdAt ? dateTime.format(new Date(report.result.createdAt)) : report.name}</h2>
          {report.result.readable ? (
            <>
              <p className={`mt-2 text-sm ${report.result.ok ? "text-[var(--huis-groen)]" : "text-danger"}`}>
                {report.result.ok
                  ? `In orde: leesbaar en compleet. ${report.result.tables.length - report.result.missing.length} van ${report.result.tables.length} onderdelen, ${report.result.rowsInBackup} rijen en ${report.result.users} accounts.`
                  : `Niet in orde: ${report.result.missing.length > 0 ? `deze onderdelen ontbreken: ${report.result.missing.join(", ")}.` : "de datum of de accounts ontbreken."}`}
              </p>
              {report.result.ageDays !== null && report.result.ageDays > 8 && (
                <p className="mt-1 text-xs text-danger">Deze back-up is {report.result.ageDays} dagen oud. Er hoort elke week een nieuwe te komen.</p>
              )}
              {report.result.tables.some((t) => t.status === "meer-dan-nu") && (
                <p className="mt-1 text-xs text-muted">
                  Sommige onderdelen hadden toen meer rijen dan nu ({report.result.tables.filter((t) => t.status === "meer-dan-nu").map((t) => t.table).join(", ")}): er is sindsdien iets verwijderd. Dat kan kloppen.
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-danger">Deze back-up kon niet worden gelezen. Maak een nieuwe en download een kopie.</p>
          )}
          <p className="mt-3 text-xs text-muted">
            Dit controleert alleen of de back-up leesbaar en compleet is; er wordt niets teruggezet.
          </p>
        </div>
      )}

      {restore && (
        <RestoreDialog
          name={restore.backup.name}
          date={restore.backup.createdAt ? dateTime.format(new Date(restore.backup.createdAt)) : restore.backup.name}
          parts={restore.parts}
          onClose={() => setRestore(null)}
        />
      )}
    </div>
  );
}
