/** De soorten meldingen die je kunt aan- of uitzetten. Een melding hoort bij een soort op grond van het begin van haar id. */
export const REMINDER_GROUPS: { key: string; label: string; hint: string; prefixes: string[] }[] = [
  { key: "week", label: "Weekoverzicht", hint: "Op zondagochtend een korte samenvatting van de komende week", prefixes: ["week-"] },
  { key: "agenda", label: "Afspraken", hint: "Wat er vandaag of morgen in de agenda staat", prefixes: ["agenda-"] },
  { key: "planning", label: "Klussen", hint: "Een klus uit Planning die gaat beginnen", prefixes: ["planning-"] },
  { key: "onderhoud", label: "Onderhoud", hint: "Onderhoud aan het huis dat aan de beurt is", prefixes: ["onderhoud-"] },
  { key: "vuilnis", label: "Vuilnis", hint: "Welke container aan de straat moet", prefixes: ["vuilnis-"] },
  { key: "contracten", label: "Contracten & garanties", hint: "Als je nog kunt opzeggen of een garantie bijna afloopt", prefixes: ["contract-"] },
  { key: "auto", label: "Auto", hint: "Een maand voor de APK en voor het verlengen van je autoverzekering", prefixes: ["auto-"] },
  { key: "budget", label: "Budget", hint: "Een hoofdpost die bijna op is of over het budget gaat", prefixes: ["budget-"] },
  { key: "verjaardagen", label: "Verjaardagen", hint: "Twee weken van tevoren en op de dag zelf", prefixes: ["verjaardag-"] },
  { key: "energie", label: "Meterstanden", hint: "Een herinnering om je meterstanden op te nemen", prefixes: ["meter-"] },
  { key: "afschrift", label: "Afschrift en maandoverzicht", hint: "Een herinnering om je afschrift in te lezen en als het maandoverzicht klaarstaat", prefixes: ["afschrift-", "maandoverzicht-"] },
  { key: "jaarlijks", label: "Vaste momenten in het jaar", hint: "Zorgverzekering vergelijken, belastingaangifte, toeslagen en dergelijke", prefixes: ["moment-"] },
  { key: "extra", label: "Extra inkomsten", hint: "Als je extra inkomsten van deze week nog niet hebt ingevuld", prefixes: ["extra-inkomsten-"] },
  { key: "noodmap", label: "Noodmap", hint: "De jaarlijkse controle van de Noodmap", prefixes: ["noodmap-"] },
];

const KEYS = new Set(REMINDER_GROUPS.map((g) => g.key));

/** Bij welke soort een melding hoort, of null als we hem niet kennen (die laten we altijd door). */
export function groupOf(id: string): string | null {
  return REMINDER_GROUPS.find((g) => g.prefixes.some((p) => id.startsWith(p)))?.key ?? null;
}

/** Laat meldingen weg van de soorten die uit staan. */
export function filterMuted<T extends { id: string }>(reminders: T[], muted: string[] | null | undefined): T[] {
  if (!muted || muted.length === 0) return reminders;
  const off = new Set(muted);
  return reminders.filter((r) => {
    const group = groupOf(r.id);
    return group === null || !off.has(group);
  });
}

/** Alleen bekende soorten, zonder dubbele. */
export function sanitizeMuted(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((k): k is string => typeof k === "string" && KEYS.has(k)))];
}
