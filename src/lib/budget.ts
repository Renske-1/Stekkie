export const FREQUENTIE_FACTOR: Record<string, number> = {
  week: 52,
  tweeweken: 26,
  vierweken: 13,
  maand: 12,
  kwartaal: 4,
  jaar: 1,
};

export const FREQUENTIE_LABEL: Record<string, string> = {
  week: "Week",
  tweeweken: "2 weken",
  vierweken: "4 weken",
  maand: "Maand",
  kwartaal: "Kwartaal",
  jaar: "Jaar",
};

/** Rekent een bedrag met een frequentie om naar een maandelijks gemiddelde. */
export function monthlyAmount(amount: number, frequency: string) {
  const factor = FREQUENTIE_FACTOR[frequency] ?? 12;
  return (amount * factor) / 12;
}

export type BudgetSectionType = "inkomsten" | "uitgaven";
export type BudgetSectionRole = "normaal" | "sparen" | "wonen";

export type BudgetSectionRow = {
  id: string;
  label: string;
  type: BudgetSectionType;
  role: BudgetSectionRole;
};

/** Kleuren voor de donutgrafiek op Overzicht — hoofdposten zijn nu vrij benoembaar, dus op volgorde toegekend i.p.v. op naam. */
export const SECTION_PALETTE = ["#149a5e", "#2f6fb0", "#3f9142", "#9c3f7a", "#2b6f66", "#d99b52"];

/**
 * Geeft de nieuwe volgorde (id's) nadat de hoofdpost met `id` één plek omhoog of omlaag is geschoven.
 * Staat hij al bovenaan/onderaan, of is het id onbekend, dan blijft de volgorde ongewijzigd.
 */
export function moveInOrder(ids: string[], id: string, direction: "up" | "down"): string[] {
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
