import type { BankRow } from "./bankCsv";

// Een bankafschrift als pdf (met echte tekst, geen scan) omzetten naar regels: datum, bedrag, tegenpartij en
// omschrijving. Elke bank maakt zijn pdf anders, dus we lezen de kolommen van de tabel zelf af (waar staat "Af",
// "Bij", "Bedrag", "Saldo") in plaats van één bank na te bouwen. Alles gebeurt in de browser; het bestand verlaat
// je apparaat niet. De uitkomst is een voorstel dat je vóór het importeren nog kunt controleren.

export type PdfItem = { x: number; width: number; text: string };
export type PdfLine = { page: number; y: number; items: PdfItem[] };

export type StatementResult = {
  rows: BankRow[];
  /** Regels waarvan we niet zeker weten of het geld eraf of erbij ging (we nemen dan "eraf" aan). */
  uncertain: number;
  /** Regels die we hebben overgeslagen omdat er geen bedrag bij stond. */
  skipped: number;
};

const MONTHS: Record<string, number> = {
  jan: 1, januari: 1, feb: 2, februari: 2, mrt: 3, maa: 3, maart: 3, apr: 4, april: 4, mei: 5, jun: 6, juni: 6,
  jul: 7, juli: 7, aug: 8, augustus: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const AMOUNT_ITEM = /^[+-]?\s?€?\s?[+-]?\d{1,3}(?:\.\d{3})*,\d{2}\s?[+-]?$|^[+-]?\s?€?\s?[+-]?\d+,\d{2}\s?[+-]?$/;
const SIGN_WORDS: Record<string, "af" | "bij"> = { af: "af", bij: "bij", debet: "af", credit: "bij", db: "af", cr: "bij", d: "af", c: "bij", dr: "af" };
const HEADER_WORDS = new Set(["af", "bij", "bedrag", "saldo", "debet", "credit", "mutatie"]);
const SKIP_LINE = /\b(begin|eind|slot|nieuw|vorig|openings)?saldo\b|\btotaal\b|\boverdracht\b|pagina \d+/i;

const pad = (n: number) => String(n).padStart(2, "0");

function isValid(year: number, month: number, day: number) {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

/** Leest een datum aan het begin van een tekst. Zonder jaar nemen we `fallbackYear`. */
export function parseLeadingDate(text: string, fallbackYear: number | null): { date: string; rest: string } | null {
  const t = text.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})\b\s*(.*)$/);
  if (m && isValid(+m[1], +m[2], +m[3])) return { date: `${m[1]}-${m[2]}-${m[3]}`, rest: m[4] };

  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b\s*(.*)$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    if (isValid(year, +m[2], +m[1])) return { date: `${year}-${pad(+m[2])}-${pad(+m[1])}`, rest: m[4] };
  }

  m = t.match(/^(\d{1,2})\s+([a-zA-Z]{3,9})\.?(?:\s+(\d{4}))?\b\s*(.*)$/);
  if (m) {
    const month = MONTHS[m[2].toLowerCase()];
    const year = m[3] ? +m[3] : fallbackYear;
    if (month && year && isValid(year, month, +m[1])) return { date: `${year}-${pad(month)}-${pad(+m[1])}`, rest: m[4] };
  }

  // dd-mm zonder jaar (komt voor op afschriften waarvan het jaar in de kop staat)
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})\b(?![-/.]\d)\s*(.*)$/);
  if (m && fallbackYear && isValid(fallbackYear, +m[2], +m[1])) return { date: `${fallbackYear}-${pad(+m[2])}-${pad(+m[1])}`, rest: m[3] };
  return null;
}

/** "1.234,56" of "-12,30" of "12,30-" naar een getal; het teken is -1, 1 of 0 (onbekend). */
export function parseAmount(text: string): { value: number; sign: -1 | 0 | 1 } | null {
  const t = text.replace(/[€\s]/g, "");
  if (!AMOUNT_ITEM.test(text.trim()) && !/^[+-]?\d{1,3}(?:\.\d{3})*,\d{2}[+-]?$|^[+-]?\d+,\d{2}[+-]?$/.test(t)) return null;
  const sign: -1 | 0 | 1 = /^-|-$/.test(t) ? -1 : /^\+|\+$/.test(t) ? 1 : 0;
  const digits = t.replace(/[+-]/g, "").replace(/\./g, "").replace(",", ".");
  const value = Number(digits);
  return Number.isFinite(value) ? { value, sign } : null;
}

const center = (item: PdfItem) => item.x + item.width / 2;

type Columns = { af?: number; bij?: number; bedrag?: number; saldo?: number };

/** Zoekt de kopregel van de tabel ("Datum ... Af Bij Saldo") en onthoudt waar de kolommen staan. */
function findColumns(lines: PdfLine[]): Columns {
  for (const line of lines) {
    const found: Columns = {};
    let count = 0;
    for (const item of line.items) {
      const word = item.text.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (!HEADER_WORDS.has(word)) continue;
      count++;
      if (word === "af" || word === "debet") found.af = center(item);
      else if (word === "bij" || word === "credit") found.bij = center(item);
      else if (word === "saldo") found.saldo = center(item);
      else found.bedrag = center(item);
    }
    if (count >= 2) return found;
  }
  return {};
}

function nearestColumn(x: number, columns: Columns) {
  let best: keyof Columns | null = null;
  let distance = Infinity;
  for (const key of Object.keys(columns) as (keyof Columns)[]) {
    const d = Math.abs(x - (columns[key] as number));
    if (d < distance) {
      distance = d;
      best = key;
    }
  }
  return best;
}

function findYear(lines: PdfLine[]): number | null {
  for (const line of lines.slice(0, 80)) {
    const text = line.items.map((i) => i.text).join(" ");
    const m = text.match(/\b(20\d{2})\b/);
    if (m) return Number(m[1]);
  }
  return null;
}

type Block = { date: string; lines: PdfLine[] };

/** Zet de regels van een afschrift om naar transacties. */
export function parseStatementLines(lines: PdfLine[]): StatementResult {
  const columns = findColumns(lines);
  const hasColumns = Object.keys(columns).length > 0;
  const year = findYear(lines);

  // 1. Groepeer: een transactie begint met een regel die met een datum begint.
  const blocks: Block[] = [];
  let open = false;
  let skipped = 0;
  let lastPage = 0;
  for (const line of lines) {
    // Een nieuwe pagina begint met een kop en kolomnamen: die horen niet bij de transactie van de vorige pagina.
    if (line.page !== lastPage) open = false;
    lastPage = line.page;

    const text = line.items.map((i) => i.text).join(" ").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const lead = parseLeadingDate(text, year);
    const headerWords = line.items.filter((i) => HEADER_WORDS.has(i.text.trim().toLowerCase().replace(/[^a-z]/g, ""))).length;
    if (lead) {
      blocks.push({ date: lead.date, lines: [line] });
      open = true;
    } else if (SKIP_LINE.test(text) || headerWords >= 2) {
      // Een saldoregel, totaal of herhaalde kop hoort niet bij de transactie erboven en sluit die af.
      if (open || line.items.some((i) => parseAmount(i.text.trim()))) skipped++;
      open = false;
    } else if (open) {
      blocks[blocks.length - 1].lines.push(line);
    }
  }

  type Draft = { date: string; amountItems: { value: number; sign: -1 | 0 | 1; x: number }[]; words: ("af" | "bij")[]; counterparty: string; description: string };
  const drafts: Draft[] = [];

  const isDateOnly = (raw: string) => /^\d{1,2}[-/.]\d{1,2}([-/.]\d{2,4})?$/.test(raw);

  for (const block of blocks) {
    const [firstLine] = block.lines;
    const firstText = firstLine.items.map((i) => i.text).join(" ").replace(/\s+/g, " ").trim();
    if (SKIP_LINE.test(firstText)) {
      skipped++;
      continue;
    }

    const amountItems: Draft["amountItems"] = [];
    const words: ("af" | "bij")[] = [];
    const firstParts: string[] = [];
    const moreParts: string[] = [];
    let dateSeen = false;

    for (const line of block.lines) {
      const isFirst = line === firstLine;
      for (const item of line.items) {
        const raw = item.text.trim();
        if (!raw) continue;
        if (isFirst) {
          const amount = parseAmount(raw);
          if (amount) {
            amountItems.push({ ...amount, x: center(item) });
            continue;
          }
          const word = SIGN_WORDS[raw.toLowerCase().replace(/[^a-z]/g, "")];
          if (word && raw.length <= 5) {
            words.push(word);
            continue;
          }
          if (!dateSeen) {
            const lead = parseLeadingDate(raw, year);
            if (lead) {
              dateSeen = true;
              if (lead.rest) firstParts.push(lead.rest);
              continue;
            }
          }
          // een tweede datum (valutadatum) laten we weg
          if (isDateOnly(raw)) continue;
          firstParts.push(raw);
        } else {
          moreParts.push(raw);
        }
      }
    }

    if (amountItems.length === 0) {
      skipped++;
      continue;
    }
    const counterparty = firstParts.join(" ");
    drafts.push({ date: block.date, amountItems, words, counterparty, description: (moreParts.length > 0 ? moreParts.join(" ") : counterparty) });
  }

  // 2. Zonder kopregel: staat er op elke regel een tweede bedrag, dan is dat het saldo na de boeking.
  const balanceInLine = !hasColumns && drafts.length > 0 && drafts.every((d) => d.amountItems.length >= 2);

  const rows: BankRow[] = [];
  let uncertain = 0;

  for (const d of drafts) {
    let items = d.amountItems;
    if (hasColumns) {
      items = items.filter((a) => nearestColumn(a.x, columns) !== "saldo");
      if (items.length === 0) continue;
    } else if (balanceInLine) {
      items = items.slice(0, -1);
    }
    const chosen = items[0];

    let sign: -1 | 1 | null = null;
    if (hasColumns) {
      const column = nearestColumn(chosen.x, columns);
      if (column === "af") sign = -1;
      else if (column === "bij") sign = 1;
    }
    if (sign === null && chosen.sign !== 0) sign = chosen.sign;
    if (sign === null && d.words.length > 0) sign = d.words[0] === "af" ? -1 : 1;
    if (sign === null) {
      sign = -1;
      uncertain++;
    }

    rows.push({ date: d.date, amount: Math.round(sign * chosen.value * 100) / 100, counterparty: d.counterparty.slice(0, 200), description: d.description.slice(0, 500) });
  }

  return { rows, uncertain, skipped };
}

// ---------------------------------------------------------------- pdf.js: tekst met posities

type PdfTextItem = { str?: string; transform?: number[]; width?: number };
type PdfJs = {
  getDocument: (src: { data: Uint8Array }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: PdfTextItem[] }> }> }> };
};

/** Haalt per pagina de tekstregels met posities uit een pdf. Items op dezelfde hoogte vormen één regel. */
export async function extractPdfLines(data: ArrayBuffer, pdfjs: PdfJs): Promise<PdfLine[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
  const lines: PdfLine[] = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();

    const rows: { y: number; items: PdfItem[] }[] = [];
    for (const raw of content.items) {
      const text = raw.str ?? "";
      if (!text.trim() || !raw.transform) continue;
      const x = raw.transform[4];
      const y = raw.transform[5];
      const item: PdfItem = { x, width: raw.width ?? text.length * 4, text };
      const row = rows.find((r) => Math.abs(r.y - y) < 2.5);
      if (row) row.items.push(item);
      else rows.push({ y, items: [item] });
    }

    rows.sort((a, b) => b.y - a.y);
    for (const row of rows) lines.push({ page: pageNumber, y: row.y, items: row.items.sort((a, b) => a.x - b.x) });
  }
  return lines;
}
