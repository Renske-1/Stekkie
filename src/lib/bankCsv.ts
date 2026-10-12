export type CsvTable = { headers: string[]; rows: string[][] };

export type ColumnMapping = {
  date: number | null;
  amount: number | null;
  /** Kolom met "Af"/"Bij" (ING): het bedrag zelf is dan altijd positief. */
  signColumn: number | null;
  counterparty: number | null;
  descriptions: number[];
};

export type BankRow = { date: string; amount: number; counterparty: string; description: string };

const MAX_DESCRIPTION = 500;

function detectDelimiter(text: string) {
  const counts: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;
  for (const c of text) {
    if (c === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (c === "\n" || c === "\r")) break;
    else if (!inQuotes && c in counts) counts[c] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    : ",";
}

/** Leest CSV-tekst (komma, puntkomma of tab; met aanhalingstekens). De eerste regel is de kop. */
export function parseCsv(input: string): CsvTable {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);

  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;

  const endRecord = () => {
    record.push(field);
    field = "";
    if (record.some((f) => f.trim() !== "")) records.push(record);
    record = [];
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      record.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRecord();
    } else field += c;
  }
  endRecord();

  const [headers = [], ...rows] = records;
  return { headers: headers.map((h) => h.trim()), rows };
}

const norm = (h: string) => h.trim().toLowerCase();

function findHeader(headers: string[], exact: string[], fallback?: (h: string) => boolean) {
  const normalized = headers.map(norm);
  for (const name of exact) {
    const i = normalized.indexOf(name);
    if (i >= 0) return i;
  }
  if (fallback) {
    const i = normalized.findIndex(fallback);
    if (i >= 0) return i;
  }
  return null;
}

/** Raadt welke kolom wat is, aan de hand van de kopregel (ING, Rabobank, bunq en vergelijkbaar). */
export function detectMapping(headers: string[]): ColumnMapping {
  const date = findHeader(
    headers,
    ["datum", "boekdatum", "transactiedatum", "date", "valutadatum"],
    (h) => h.includes("datum") && !h.includes("rente"),
  );
  const amount = findHeader(
    headers,
    ["bedrag (eur)", "bedrag", "amount", "transactiebedrag"],
    (h) => h.includes("bedrag") && !h.includes("oorspr") && !h.includes("saldo"),
  );
  const signColumn = findHeader(headers, ["af bij", "af/bij", "debet/credit"]);
  const counterparty = findHeader(headers, [
    "naam tegenpartij",
    "naam / omschrijving",
    "name",
    "naam",
    "tegenpartij",
  ]);

  const descriptionNames = ["mededelingen", "omschrijving-1", "omschrijving-2", "omschrijving-3", "omschrijving", "description"];
  const descriptions = headers
    .map((h, i) => (descriptionNames.includes(norm(h)) && i !== counterparty ? i : -1))
    .filter((i) => i >= 0);

  return { date, amount, signColumn, counterparty, descriptions };
}

/** "1.234,56", "-12,34", "+12.34", "€ 5,00" → getal; null als het geen bedrag is. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[€\s]/g, "");
  if (!s) return null;
  let sign = 1;
  if (s.startsWith("-")) {
    sign = -1;
    s = s.slice(1);
  } else if (s.startsWith("+")) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s)) return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    s = s.split(thousands).join("").replace(decimal, ".");
  } else if (lastComma >= 0) {
    s = s.split(".").join("").replace(",", ".");
  } else if (lastDot >= 0) {
    // Alleen punten: "12.34" is een decimaal bedrag, "1.234" of "1.234.567" zijn duizendtallen.
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.split(".").join("");
  }

  const value = Number(s);
  return Number.isFinite(value) ? sign * value : null;
}

/** 20241231, 2024-12-31, 31-12-2024, 31/12/2024 en 31-12-24 → "YYYY-MM-DD"; null als het geen datum is. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let year: number, month: number, day: number;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/)) || (m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) {
    [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  } else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) {
    [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  } else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/))) {
    [day, month, year] = [Number(m[1]), Number(m[2]), 2000 + Number(m[3])];
  } else return null;

  const valid = new Date(Date.UTC(year, month - 1, day));
  if (valid.getUTCFullYear() !== year || valid.getUTCMonth() !== month - 1 || valid.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Zet de ruwe tabel om naar nette regels; regels zonder bruikbare datum of bedrag worden overgeslagen. */
export function normalizeRows(table: CsvTable, mapping: ColumnMapping) {
  const rows: BankRow[] = [];
  let skipped = 0;
  if (mapping.date === null || mapping.amount === null) return { rows, skipped: table.rows.length };

  for (const cells of table.rows) {
    const date = parseDate(cells[mapping.date] ?? "");
    let amount = parseAmount(cells[mapping.amount] ?? "");
    if (!date || amount === null) {
      skipped += 1;
      continue;
    }
    if (mapping.signColumn !== null) {
      const sign = norm(cells[mapping.signColumn] ?? "");
      if (sign.startsWith("af") || sign.startsWith("deb")) amount = -Math.abs(amount);
      else if (sign.startsWith("bij") || sign.startsWith("cred")) amount = Math.abs(amount);
    }

    const counterparty = (mapping.counterparty !== null ? (cells[mapping.counterparty] ?? "") : "").replace(/\s+/g, " ").trim();
    const description = mapping.descriptions
      .map((i) => cells[i] ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_DESCRIPTION);

    rows.push({ date, amount: Math.round(amount * 100) / 100, counterparty: counterparty.slice(0, 200), description });
  }
  return { rows, skipped };
}

export type ImportRow = BankRow & { occurrence: number };

/**
 * Nummert identieke regels in het hele bestand (2 keer dezelfde aankoop op een dag is twee transacties).
 * Dat gebeurt vóór het opsplitsen in blokken, zodat een volgende import dezelfde regels weer herkent.
 */
export function withOccurrences(rows: BankRow[]): ImportRow[] {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const key = [row.date, row.amount.toFixed(2), row.counterparty, row.description].join("|");
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    return { ...row, occurrence };
  });
}
