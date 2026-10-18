export type RecurringTx = {
  id: string;
  date: string;
  amount: number | string;
  counterparty: string | null;
  description: string | null;
  status: string;
  section_id: string | null;
  item_id: string | null;
};

export type RecurringSuggestion = {
  /** Genormaliseerde naam van de tegenpartij. */
  key: string;
  /** Hoe het eruitziet op het afschrift (de meest gebruikte schrijfwijze). */
  name: string;
  /** Het bedrag per maand (het gemiddelde van de gevonden betalingen, positief). */
  amount: number;
  /** De dag van de maand waarop het meestal gebeurt. */
  payDay: number;
  /** In hoeveel verschillende maanden het voorkwam. */
  months: number;
  direction: "uitgave" | "inkomst";
  txIds: string[];
  /** De hoofdpost waar de regels al in zijn ingedeeld, als dat overal dezelfde is. */
  sectionId: string | null;
};

/** Een vergelijkbare naam: kleine letters, zonder cijfers en leestekens, de eerste drie woorden. */
export function normalizeCounterparty(name: string | null | undefined) {
  return (name ?? "")
    .toLowerCase()
    .replace(/[^a-z\u00e0-\u00ff\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 3)
    .join(" ");
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const MIN_MONTHS = 3;

/**
 * Zoekt betalingen die elke maand terugkomen met ongeveer hetzelfde bedrag (abonnementen, verzekeringen, salaris)
 * en die nog niet aan een post in Vast budget hangen. `existingNames` zijn de namen van bestaande posten: wat daar al
 * op lijkt, wordt niet nog eens voorgesteld.
 */
export function detectRecurring(transactions: RecurringTx[], existingNames: string[] = []): RecurringSuggestion[] {
  const known = existingNames.map((n) => normalizeCounterparty(n)).filter((n) => n.length >= 4);

  const groups = new Map<string, RecurringTx[]>();
  for (const tx of transactions) {
    if (tx.status === "genegeerd" || tx.item_id) continue;
    const amount = Number(tx.amount);
    if (!Number.isFinite(amount) || amount === 0) continue;
    const key = normalizeCounterparty(tx.counterparty);
    if (key.length < 3) continue;
    const groupKey = `${amount < 0 ? "u" : "i"}|${key}`;
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), tx]);
  }

  const result: RecurringSuggestion[] = [];
  for (const [groupKey, txs] of groups) {
    const key = groupKey.slice(2);
    if (known.some((n) => n.includes(key) || key.includes(n))) continue;

    const amounts = txs.map((t) => Math.abs(Number(t.amount)));
    const typical = median(amounts);
    const tolerance = Math.max(typical * 0.15, 3);
    const similar = txs.filter((t) => Math.abs(Math.abs(Number(t.amount)) - typical) <= tolerance);

    const months = new Set(similar.map((t) => t.date.slice(0, 7)));
    if (months.size < MIN_MONTHS) continue;

    const names = new Map<string, number>();
    for (const t of similar) names.set((t.counterparty ?? "").trim(), (names.get((t.counterparty ?? "").trim()) ?? 0) + 1);
    const name = [...names.entries()].sort((a, b) => b[1] - a[1])[0][0] || key;

    const sections = new Set(similar.map((t) => t.section_id));
    result.push({
      key,
      name,
      amount: Math.round((similar.reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0) / similar.length) * 100) / 100,
      payDay: Math.round(median(similar.map((t) => Number(t.date.slice(8, 10))))),
      months: months.size,
      direction: groupKey.startsWith("u") ? "uitgave" : "inkomst",
      txIds: similar.map((t) => t.id),
      sectionId: sections.size === 1 ? ([...sections][0] ?? null) : null,
    });
  }

  return result.sort((a, b) => b.months - a.months || b.amount - a.amount);
}
