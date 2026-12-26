/** De blokken van Overzicht die je kunt aan- of uitzetten en verplaatsen, in de standaardvolgorde. */
export const OVERVIEW_BLOCKS: { key: string; label: string; hint: string }[] = [
  { key: "snel", label: "Snel een uitgave toevoegen", hint: "Het formulier bovenaan op de computer; op de telefoon gebruik je de plusknop" },
  { key: "afsluiting", label: "Maandafsluiting", hint: "Na afloop van een maand: het overschot opzij zetten" },
  { key: "binnenkort", label: "Vandaag en binnenkort", hint: "Eten, taken, afspraken, verjaardagen en vaste lasten van de komende dagen" },
  { key: "potjes", label: "Je potjes", hint: "Wat er in je potjes zit; hoe voller, hoe groter de plant" },
  { key: "cijfers", label: "Cijfers per maand", hint: "Inkomen, sparen, uitgaven en wat er overblijft" },
  { key: "maand", label: "Je maand tot nu toe", hint: "Voortgang van je uitgaven naast je plan" },
  { key: "woonlasten", label: "Woonlastencheck", hint: "Je woonlasten tegenover je inkomen" },
  { key: "grafieken", label: "Grafieken", hint: "Vaste lasten per categorie en je spaarsaldo" },
  { key: "bouw", label: "Bouw en verhuizing", hint: "Alleen zichtbaar als je verbouwing aan hebt staan" },
];

const KEYS = OVERVIEW_BLOCKS.map((b) => b.key);

export type OverviewLayout = { order: string[]; hidden: string[] };

/**
 * Standaard een rustig Overzicht: snel een uitgave toevoegen, vandaag en binnenkort, je potjes en je maand tot nu
 * toe (plus de bouw, die alleen bij een verbouwing verschijnt). De rest zet je aan via Instellingen.
 */
const CALM = ["snel", "binnenkort", "potjes", "maand"];
export const DEFAULT_LAYOUT: OverviewLayout = {
  order: [...CALM, ...KEYS.filter((k) => !CALM.includes(k))],
  hidden: ["afsluiting", "cijfers", "woonlasten", "grafieken"],
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const known = (value: unknown): string[] => (Array.isArray(value) ? value.filter((k): k is string => typeof k === "string" && KEYS.includes(k)) : []);

/** Maakt van wat er is opgeslagen een geldige indeling: onbekende blokken vallen weg, nieuwe blokken komen achteraan (de potjes: na Vandaag en binnenkort). */
export function sanitizeLayout(raw: unknown): OverviewLayout {
  if (!isRecord(raw)) return { order: [...DEFAULT_LAYOUT.order], hidden: [...DEFAULT_LAYOUT.hidden] };
  const source = raw;
  const order = [...new Set(known(source.order))];
  if (order.includes("binnenkort") && !order.includes("potjes")) order.splice(order.indexOf("binnenkort") + 1, 0, "potjes");
  for (const key of KEYS) if (!order.includes(key)) order.push(key);
  return { order, hidden: [...new Set(known(source.hidden))] };
}

/** De blokken die getoond worden, in volgorde. */
export const visibleBlocks = (layout: OverviewLayout) => layout.order.filter((k) => !layout.hidden.includes(k));

/** Schuift een blok een plek omhoog of omlaag. */
export function moveBlock(order: string[], key: string, direction: "up" | "down"): string[] {
  const index = order.indexOf(key);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= order.length) return order;
  const next = [...order];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
