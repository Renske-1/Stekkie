export const DEDUCTIBLE_KINDS = {
  zorg: "Zorgkosten",
  gift: "Giften",
  studie: "Studiekosten",
  overig: "Anders",
} as const;

export type DeductibleKind = keyof typeof DEDUCTIBLE_KINDS;

/** Een geldige soort, of null (niet aftrekbaar). */
export function parseDeductible(value: unknown): DeductibleKind | null {
  return typeof value === "string" && Object.hasOwn(DEDUCTIBLE_KINDS, value) ? (value as DeductibleKind) : null;
}

export type DeductibleRow = { date: string; description: string | null; amount: number | string; deductible: string | null };

/** De gemarkeerde uitgaven per soort, met een totaal; alleen soorten waar iets in zit. */
export function groupDeductible(rows: DeductibleRow[]) {
  const groups = new Map<DeductibleKind, { kind: DeductibleKind; label: string; total: number; rows: DeductibleRow[] }>();
  for (const row of rows) {
    const kind = parseDeductible(row.deductible);
    if (!kind) continue;
    const group = groups.get(kind) ?? { kind, label: DEDUCTIBLE_KINDS[kind], total: 0, rows: [] };
    group.total += Number(row.amount);
    group.rows.push(row);
    groups.set(kind, group);
  }
  return (Object.keys(DEDUCTIBLE_KINDS) as DeductibleKind[]).flatMap((k) => (groups.has(k) ? [groups.get(k)!] : []));
}
