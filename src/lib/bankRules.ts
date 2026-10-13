export type BankRule = {
  pattern: string;
  status: "vast" | "onvoorzien" | "genegeerd";
  section_id: string | null;
  item_id?: string | null;
};

/** Sleutel waarop een regel een tegenpartij herkent: de naam, zonder hoofdletters en dubbele spaties. */
export function rulePattern(counterparty: string, description = "") {
  const base = counterparty.trim() || description.trim();
  return base.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
}

/** Zoekt de passende regel voor een transactie; bij meerdere gelijke treffers wint de langste (meest specifieke). */
export function matchRule(row: { counterparty: string; description: string }, rules: BankRule[]) {
  const haystack = `${row.counterparty} ${row.description}`.toLowerCase().replace(/\s+/g, " ");
  let best: BankRule | null = null;
  for (const rule of rules) {
    if (!rule.pattern || !haystack.includes(rule.pattern)) continue;
    if (!best || rule.pattern.length > best.pattern.length) best = rule;
  }
  return best;
}
