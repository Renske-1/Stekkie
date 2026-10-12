export type ScannedReceipt = {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  merchant: string | null;
  category: string | null;
  /** Of het bedrag bij een regel als "totaal" of "te betalen" stond, of we de grootste waarde namen. */
  amountConfident: boolean;
};

const AMOUNT = /(?<![\d.,])(\d{1,3}(?:[.\s]\d{3})*|\d+)\s?[.,]\s?(\d{2})(?![\d])/g;

function amountsIn(line: string): number[] {
  const found: number[] = [];
  for (const m of line.matchAll(AMOUNT)) {
    const whole = m[1].replace(/[.\s]/g, "");
    const value = Number(`${whole}.${m[2]}`);
    if (Number.isFinite(value) && value > 0 && value < 100000) found.push(value);
  }
  return found;
}

// Hoe zwaarder het woord, hoe zekerder dat dit het eindbedrag is. "Contant" slaan we over: dat is wat
// iemand gaf, niet wat het kostte.
const STRONG = /te betalen|totaal ?bedrag|totaal te|amount due|total due|\bbetaald\b|\bte voldoen\b/;
const TOTAL = /\btotaal\b|\btotal\b|\bpin(nen)?\b|\bpinpas\b|\bmaestro\b|\bv ?pay\b|\bmastercard\b|\bvisa\b|\bbetaling\b|\bbedrag\b/;
const SKIP = /subtotaal|\bbtw\b|\bkorting\b|\bretour\b|wisselgeld|bespaard|statiegeld|\bcontant\b|\bgegeven\b|\bterug\b/;

export function findAmount(text: string): { amount: number | null; confident: boolean } {
  const lines = text.split(/\r?\n/).map((l) => l.trim().toLowerCase());
  let best: { score: number; amount: number } | null = null;

  lines.forEach((line, i) => {
    if (SKIP.test(line)) return;
    const score = STRONG.test(line) ? 3 : TOTAL.test(line) ? 2 : 0;
    if (!score) return;
    let amounts = amountsIn(line);
    if (amounts.length === 0 && lines[i + 1] && !SKIP.test(lines[i + 1])) amounts = amountsIn(lines[i + 1]);
    if (amounts.length === 0) return;
    const amount = Math.max(...amounts);
    if (!best || score > best.score || (score === best.score && amount > best.amount)) best = { score, amount };
  });

  if (best) return { amount: (best as { amount: number }).amount, confident: true };

  const all = lines.filter((l) => !SKIP.test(l)).flatMap(amountsIn);
  return all.length > 0 ? { amount: Math.max(...all), confident: false } : { amount: null, confident: false };
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mrt: 3, maa: 3, apr: 4, mei: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, nov: 11, dec: 12,
};

function isoIfValid(year: number, month: number, day: number, today: string): string | null {
  if (year < 100) year += 2000;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  const iso = d.toISOString().slice(0, 10);
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const earliest = new Date(`${today}T00:00:00Z`);
  earliest.setUTCFullYear(earliest.getUTCFullYear() - 6);
  return d <= tomorrow && d >= earliest ? iso : null;
}

export function findDate(text: string, today: string): string | null {
  const patterns: { re: RegExp; read: (m: RegExpMatchArray) => [number, number, number] }[] = [
    { re: /\b(\d{4})-(\d{2})-(\d{2})\b/g, read: (m) => [Number(m[1]), Number(m[2]), Number(m[3])] },
    { re: /\b(\d{1,2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{4}|\d{2})\b/g, read: (m) => [Number(m[3]), Number(m[2]), Number(m[1])] },
    {
      re: /\b(\d{1,2})\s?(jan|feb|mrt|maa|apr|mei|jun|jul|aug|sep|okt|nov|dec)[a-z]*\.?\s?(\d{4}|\d{2})\b/gi,
      read: (m) => [Number(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1])],
    },
  ];

  for (const { re, read } of patterns) {
    for (const m of text.matchAll(re)) {
      const [y, mo, d] = read(m);
      const iso = isoIfValid(y, mo, d, today);
      if (iso) return iso;
    }
  }
  return null;
}

const NOT_A_NAME = /kassabon|\bbon\b|datum|\btel\b|telefoon|www\.|\.nl|\.com|klantenservice|\bbtw\b|\bkvk\b|adres|straat|\bkassa\b|\bfactuur\b|welkom|bedankt|^\W*$/i;

export function findMerchant(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/[^\p{L}\p{N}&'. -]/gu, " ").replace(/\s+/g, " ").trim())
    .slice(0, 10);

  for (const line of lines) {
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    if (letters < 3 || letters < line.length * 0.5 || NOT_A_NAME.test(line)) continue;
    const name = line
      .slice(0, 40)
      .toLowerCase()
      .replace(/(^|\s)(\p{L})/gu, (_, space: string, c: string) => space + c.toUpperCase());
    return name;
  }
  return null;
}

const CATEGORY_WORDS: [string, RegExp][] = [
  ["Auto", /\bshell\b|\besso\b|\btinq\b|\bbp\b|totalenergies|tankstation|\bgarage\b|\bapk\b|\bbanden\b|kwik[ -]?fit|halfords|q-park|parkeer/],
  ["Huis & tuin", /\bgamma\b|\bpraxis\b|\bkarwei\b|hornbach|\bikea\b|intratuin|tuincentrum|bouwmarkt|\bhubo\b|\bjysk\b|\bhema\b/],
  ["Gezondheid", /apotheek|drogist|kruidvat|\betos\b|huisarts|tandarts|fysio|specsavers|hans anders|\boptiek/],
  ["Huisdier", /dierenarts|dierenwinkel|dierenspeciaalzaak|pets place|\bdibevo\b|zooplus/],
  ["Kleding", /\bh ?& ?m\b|\bzara\b|\bc ?& ?a\b|primark|\bzeeman\b|\bwibra\b|we fashion|schoenen|\bbever\b|vero moda/],
];

export function guessCategory(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [category, re] of CATEGORY_WORDS) {
    if (re.test(lower)) return category;
  }
  return null;
}

/** Haalt uit de tekst van een bonnetje (zoals tekstherkenning die oplevert) bedrag, datum, winkel en categorie. */
export function parseReceipt(text: string, today: string): ScannedReceipt {
  const { amount, confident } = findAmount(text);
  return {
    amount,
    amountConfident: confident,
    date: findDate(text, today),
    merchant: findMerchant(text),
    category: guessCategory(text),
  };
}
