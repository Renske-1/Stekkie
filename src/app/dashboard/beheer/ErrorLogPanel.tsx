"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { clearErrorLog } from "./errorLogActions";

export type ErrorLogRow = {
  id: string;
  created_at: string;
  source: "server" | "client";
  path: string | null;
  message: string;
};

const dateTime = new Intl.DateTimeFormat("nl-NL", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Amsterdam",
});

export default function ErrorLogPanel({ rows, tableMissing }: { rows: ErrorLogRow[]; tableMissing: boolean }) {
  const { showToast } = useToast();
  const [clearing, setClearing] = useState(false);

  async function handleClear() {
    if (!window.confirm("Alle foutmeldingen wissen?")) return;
    setClearing(true);
    try {
      await clearErrorLog();
      showToast("Foutlog gewist.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Wissen mislukt."), "error");
    } finally {
      setClearing(false);
    }
  }

  if (tableMissing) {
    return (
      <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
        De foutlog is nog niet ingeschakeld: de tabel ontbreekt in de database.
      </p>
    );
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-foreground">Laatste foutmeldingen ({rows.length})</h2>
        {rows.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            disabled={clearing}
            className="text-xs text-muted hover:text-danger disabled:opacity-60"
          >
            Alles wissen
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">
        Dezelfde fout op dezelfde pagina wordt maar één keer per 10 minuten vastgelegd.
      </p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Geen foutmeldingen. Goed nieuws.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id} className="py-3 text-sm">
              <p className="break-words text-foreground">{row.message}</p>
              <p className="mt-1 text-xs text-muted">
                {dateTime.format(new Date(row.created_at))} · {row.source === "server" ? "server" : "browser"}
                {row.path ? ` · ${row.path}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
