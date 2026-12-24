"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useMemo, useState } from "react";
import { readStatementPdf } from "@/lib/bankPdfClient";
import type { StatementResult } from "@/lib/bankPdf";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  detectMapping,
  normalizeRows,
  parseCsv,
  withOccurrences,
  type BankRow,
  type ColumnMapping,
  type CsvTable,
} from "@/lib/bankCsv";
import { importTransactions } from "./actions";

const CHUNK = 500;

type Loaded = { fileName: string; table: CsvTable; mapping: ColumnMapping };
type LoadedPdf = { fileName: string; result: StatementResult };

export default function BankImport() {
  const { showToast } = useToast();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [inputKey, setInputKey] = useState(0);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      setLoaded(null);
      setPdf(null);
      setReading(true);
      try {
        const result = await readStatementPdf(file);
        if (result.rows.length === 0) {
          showToast("Er zijn geen transacties gevonden in dit pdf-bestand. Probeer een CSV-bestand.", "error");
          setInputKey((k) => k + 1);
        } else {
          setPdf({ fileName: file.name, result });
        }
      } catch (err) {
        showToast(actionErrorMessage(err, "Het bestand kon niet gelezen worden."), "error");
        setInputKey((k) => k + 1);
      } finally {
        setReading(false);
      }
      return;
    }

    try {
      setPdf(null);
      const table = parseCsv(await file.text());
      if (table.headers.length === 0 || table.rows.length === 0) {
        showToast("Dit bestand lijkt leeg of is geen CSV.", "error");
        return;
      }
      setLoaded({ fileName: file.name, table, mapping: detectMapping(table.headers) });
    } catch {
      showToast("Het bestand kon niet gelezen worden.", "error");
    }
  }

  const normalized = useMemo(() => (loaded ? normalizeRows(loaded.table, loaded.mapping) : null), [loaded]);

  function setColumn(key: "date" | "amount" | "signColumn" | "counterparty", value: string) {
    if (!loaded) return;
    setLoaded({ ...loaded, mapping: { ...loaded.mapping, [key]: value === "" ? null : Number(value) } });
  }

  function setDescription(value: string) {
    if (!loaded) return;
    setLoaded({ ...loaded, mapping: { ...loaded.mapping, descriptions: value === "" ? [] : [Number(value)] } });
  }

  /** Draait alle af/bij-tekens om, voor als het pdf-bestand het niet goed heeft herkend. */
  function flipPdf() {
    setPdf((p) => (p ? { ...p, result: { ...p.result, rows: p.result.rows.map((r) => ({ ...r, amount: -r.amount })), uncertain: 0 } } : p));
  }

  async function handleImport(source?: BankRow[]) {
    const base = source ?? normalized?.rows;
    if (!base || base.length === 0) return;
    setImporting(true);
    setProgress(0);
    try {
      const rows = withOccurrences(base);
      let inserted = 0;
      let duplicates = 0;
      for (let i = 0; i < rows.length; i += CHUNK) {
        const result = await importTransactions(rows.slice(i, i + CHUNK));
        inserted += result.inserted;
        duplicates += result.duplicates;
        setProgress(Math.min(rows.length, i + CHUNK));
      }
      showToast(
        duplicates > 0
          ? `${inserted} nieuwe regels toegevoegd, ${duplicates} stonden er al.`
          : `${inserted} regels toegevoegd.`,
      );
      setLoaded(null);
      setPdf(null);
      setInputKey((k) => k + 1);
    } catch (err) {
      showToast(actionErrorMessage(err, "Importeren mislukt."), "error");
    } finally {
      setImporting(false);
    }
  }

  const headers = loaded?.table.headers ?? [];
  const select = "rounded-lg border border-border bg-surface px-3 py-2 text-sm";
  const options = (
    <>
      <option value="">— geen —</option>
      {headers.map((h, i) => (
        <option key={i} value={i}>
          {h || `Kolom ${i + 1}`}
        </option>
      ))}
    </>
  );

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="text-sm font-medium text-foreground">Bankafschrift inlezen</h2>
      <p className="mt-1 text-xs text-muted">
        Download in je bankapp of internetbankieren een CSV-bestand van je afschriften (ING, Rabobank, bunq en
        vergelijkbare banken werken meestal direct) of een pdf-afschrift met tekst, en kies het hier. Een pdf wordt op je
        eigen apparaat gelezen; het bestand wordt nergens naartoe gestuurd. Regels die je al eerder hebt ingelezen worden
        overgeslagen, dus overlappende periodes zijn geen probleem.
      </p>
      <input
        key={inputKey}
        type="file"
        accept=".csv,.txt,.pdf,text/csv,application/pdf"
        onChange={handleFile}
        disabled={reading}
        className="mt-3 text-sm"
        aria-label="CSV- of pdf-bestand kiezen"
      />
      {reading && <p className="mt-2 text-xs text-muted">Het pdf-afschrift wordt gelezen…</p>}

      {pdf && (
        <div className="mt-4 flex flex-col gap-4">
          <div className="rounded-lg bg-black/5 p-3 text-sm">
            <p className="text-foreground">
              {pdf.result.rows.length} regels van {formatDate(pdf.result.rows.reduce((a, r) => (r.date < a ? r.date : a), pdf.result.rows[0].date))} tot{" "}
              {formatDate(pdf.result.rows.reduce((a, r) => (r.date > a ? r.date : a), pdf.result.rows[0].date))}
              {pdf.result.skipped > 0 && <span className="text-muted"> · {pdf.result.skipped} regels overgeslagen (saldo of totaal)</span>}
            </p>
            <ul className="mt-2 divide-y divide-border text-xs">
              {pdf.result.rows.slice(0, 6).map((r, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5">
                  <span className="min-w-0 truncate text-muted">
                    {formatDate(r.date)} · {r.counterparty || r.description || "—"}
                  </span>
                  <span className={r.amount < 0 ? "text-foreground" : "text-[var(--huis-groen)]"}>{formatCurrency(r.amount)}</span>
                </li>
              ))}
            </ul>
          </div>

          {pdf.result.uncertain > 0 ? (
            <p className="rounded-lg border-l-4 border-yellow-500 bg-yellow-500/5 p-3 text-xs text-foreground">
              Bij {pdf.result.uncertain} regel{pdf.result.uncertain === 1 ? "" : "s"} kon niet worden gezien of het geld eraf of erbij ging. We hebben &ldquo;eraf&rdquo; aangenomen. Klopt dat niet?
              Draai ze hieronder om.
            </p>
          ) : (
            <p className="text-xs text-muted">Controleer even of de bedragen en richting (af of bij) kloppen voordat je importeert.</p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => handleImport(pdf.result.rows)} disabled={importing}>
              {importing ? `Bezig… (${progress}/${pdf.result.rows.length})` : `Importeren (${pdf.result.rows.length} regels)`}
            </Button>
            <Button type="button" variant="secondary" onClick={flipPdf} disabled={importing}>
              Af en bij omdraaien
            </Button>
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                setPdf(null);
                setInputKey((k) => k + 1);
              }}
              className="text-xs text-muted hover:underline"
            >
              Annuleren
            </button>
            <span className="text-xs text-muted">{pdf.fileName}</span>
          </div>
        </div>
      )}

      {loaded && normalized && (
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ["Datum", "date"],
                ["Bedrag", "amount"],
                ["Af/Bij (alleen als het bedrag altijd positief is)", "signColumn"],
                ["Naam tegenpartij", "counterparty"],
              ] as const
            ).map(([label, key]) => (
              <label key={key} className="flex flex-col gap-1 text-xs text-muted">
                {label}
                <select className={select} value={loaded.mapping[key] ?? ""} onChange={(e) => setColumn(key, e.target.value)}>
                  {options}
                </select>
              </label>
            ))}
            <label className="flex flex-col gap-1 text-xs text-muted">
              Omschrijving
              <select className={select} value={loaded.mapping.descriptions[0] ?? ""} onChange={(e) => setDescription(e.target.value)}>
                {options}
              </select>
            </label>
          </div>

          {normalized.rows.length === 0 ? (
            <p className="text-sm text-danger">
              Er zijn geen bruikbare regels gevonden. Controleer hierboven of de kolommen Datum en Bedrag kloppen.
            </p>
          ) : (
            <div className="rounded-lg bg-black/5 p-3 text-sm">
              <p className="text-foreground">
                {normalized.rows.length} regels van {formatDate(normalized.rows.reduce((a, r) => (r.date < a ? r.date : a), normalized.rows[0].date))} tot{" "}
                {formatDate(normalized.rows.reduce((a, r) => (r.date > a ? r.date : a), normalized.rows[0].date))}
                {normalized.skipped > 0 && <span className="text-muted"> · {normalized.skipped} overgeslagen</span>}
              </p>
              <ul className="mt-2 divide-y divide-border text-xs">
                {normalized.rows.slice(0, 4).map((r, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5">
                    <span className="min-w-0 truncate text-muted">
                      {formatDate(r.date)} · {r.counterparty || r.description || "—"}
                    </span>
                    <span className={r.amount < 0 ? "text-foreground" : "text-[var(--huis-groen)]"}>{formatCurrency(r.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => handleImport()} disabled={importing || normalized.rows.length === 0}>
              {importing ? `Bezig… (${progress}/${normalized.rows.length})` : `Importeren (${normalized.rows.length} regels)`}
            </Button>
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                setLoaded(null);
                setInputKey((k) => k + 1);
              }}
              className="text-xs text-muted hover:underline"
            >
              Annuleren
            </button>
            <span className="text-xs text-muted">{loaded.fileName}</span>
          </div>
        </div>
      )}
    </div>
  );
}
