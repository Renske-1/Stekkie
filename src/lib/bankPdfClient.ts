"use client";

import { extractPdfLines, parseStatementLines, type StatementResult } from "./bankPdf";

/**
 * Leest een bankafschrift in pdf-vorm, helemaal in de browser: het bestand verlaat je apparaat niet. pdf.js en zijn
 * werker komen van onze eigen server (public/ocr, zie scripts/copy-ocr-assets.mjs).
 */
export async function readStatementPdf(file: File): Promise<StatementResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/ocr/pdf.worker.min.mjs";
  try {
    const lines = await extractPdfLines(await file.arrayBuffer(), pdfjs as never);
    if (lines.length === 0) throw new Error("GEEN_TEKST");
    return parseStatementLines(lines);
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    const message = err instanceof Error ? err.message : "";
    if (name === "PasswordException") throw new Error("Dit pdf-bestand is beveiligd met een wachtwoord. Haal de beveiliging eerst weg of download een CSV.");
    if (message === "GEEN_TEKST") throw new Error("In dit pdf-bestand staat geen leesbare tekst (misschien is het een scan of foto). Download in je bankapp een CSV of een pdf met tekst.");
    throw new Error("Dit pdf-bestand kon niet gelezen worden. Probeer een CSV-bestand.");
  }
}
