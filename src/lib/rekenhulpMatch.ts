import { averageMonthly } from "./budget";

export type MatchItem = { name: string; amount: number | string; frequency: string; months?: number[] | null; is_estimate?: boolean };

export type BudgetMatch = { amount: number; names: string[] };

/**
 * Welke post uit Vast budget hoort bij welke regel van "Wat is normaal?" — op de naam van de post. De volgorde
 * telt: de eerste regel die past, krijgt de post (zo gaat "Zorgverzekering" naar zorg en niet naar verzekeringen).
 * Een gecombineerde post als "Energie" wordt niet verdeeld; die vul je zelf in.
 */
const RULES: { key: string; test: RegExp; not?: RegExp }[] = [
  { key: "zorg", test: /zorg|eigen risico/i },
  { key: "gas", test: /\bgas\b/i },
  { key: "stroom", test: /stroom|elektra|elektriciteit/i },
  { key: "water", test: /\bwater(?!schap)/i },
  { key: "gemeente", test: /gemeente|\bozb\b|afval|riool|onroerend/i },
  { key: "mobiel", test: /mobiel|telefoon|simkaart|sim only|\bgsm\b/i },
  { key: "internet", test: /internet|\btv\b|televisie|glasvezel/i },
  { key: "streaming", test: /netflix|streaming|videoland|disney|spotify|viaplay|prime/i },
  { key: "verzekeringen", test: /verzeker|inboedel|aansprakelijkheid|opstal/i, not: /auto|leven|uitvaart|reis|arbeidsonge|overlijden|zorg/i },
  { key: "school", test: /school|ouderbijdrage/i },
  { key: "sport", test: /sport|contributie|\bclub\b|zwem|voetbal|hockey|dans|muziekles/i },
  { key: "kapper", test: /kapper|kapsalon|\bhaar/i },
  { key: "drogist", test: /drogist|kruidvat|etos|verzorging/i },
  { key: "kleding", test: /kleding|kleren|schoenen/i },
  { key: "boodschappen", test: /boodschap|supermarkt|\beten\b|voeding|albert heijn|jumbo|\blidl\b/i },
];

/** Telt per regel de maandbedragen van de passende posten op. Schattingen en posten zonder bedrag tellen niet mee. */
export function matchBudgetItems(items: MatchItem[]): Record<string, BudgetMatch> {
  const result: Record<string, BudgetMatch> = {};
  for (const item of items) {
    if (item.is_estimate) continue;
    const rule = RULES.find((r) => r.test.test(item.name) && !(r.not && r.not.test(item.name)));
    if (!rule) continue;
    const monthly = averageMonthly({ amount: item.amount, frequency: item.frequency, months: item.months ?? null });
    if (!(monthly > 0)) continue;
    const entry = (result[rule.key] ??= { amount: 0, names: [] });
    entry.amount += monthly;
    entry.names.push(item.name);
  }
  for (const entry of Object.values(result)) entry.amount = Math.round(entry.amount * 100) / 100;
  return result;
}
