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

/** Een post uit Vast budget. Met `months` telt het bedrag alleen in die maanden (1 = januari) en wordt het niet over het jaar verdeeld. */
export type BudgetAmount = { amount: number | string; frequency: string; months?: number[] | null };

const MONTH_SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

export const isSeasonal = (item: Pick<BudgetAmount, "months">) => Array.isArray(item.months) && item.months.length > 0;

/** "jan, apr, jul, okt" */
export function monthsLabel(months: number[]) {
  return [...months]
    .sort((a, b) => a - b)
    .map((m) => MONTH_SHORT[m - 1])
    .filter(Boolean)
    .join(", ");
}

/** Wat deze post bijdraagt in een bepaalde maand (1-12): bij een vaste maandenlijst het hele bedrag of niets, anders het maandgemiddelde. */
export function plannedInMonth(item: BudgetAmount, month: number) {
  if (isSeasonal(item)) return item.months!.includes(month) ? Number(item.amount) : 0;
  return monthlyAmount(Number(item.amount), item.frequency);
}

/** Het gemiddelde per maand over het hele jaar, ook voor posten die maar in sommige maanden tellen. */
export function averageMonthly(item: BudgetAmount) {
  if (isSeasonal(item)) return (Number(item.amount) * item.months!.length) / 12;
  return monthlyAmount(Number(item.amount), item.frequency);
}

export type BudgetSectionType = "inkomsten" | "uitgaven";
export type BudgetSectionRole = "normaal" | "sparen" | "wonen" | "reservering" | "onderhoud" | "buffer";

export type BudgetSectionRow = {
  id: string;
  label: string;
  type: BudgetSectionType;
  role: BudgetSectionRole;
};

/** De kopjes op Vast budget, van boven naar beneden. De soort 'buffer' heet op het scherm Onvoorzien. */
export const SECTION_GROUPS = ["vast", "reservering", "onderhoud", "buffer", "sparen"] as const;
export type SectionGroup = (typeof SECTION_GROUPS)[number];

export const SECTION_GROUP_LABEL: Record<SectionGroup, string> = {
  vast: "Vaste lasten",
  reservering: "Reserveringen",
  onderhoud: "Onderhoud",
  buffer: "Onvoorzien",
  sparen: "Sparen",
};

/** Onder welk kopje een hoofdpost valt: gewone uitgaven en woonlasten zijn vaste lasten. */
export const sectionGroup = (role: string): SectionGroup => SECTION_GROUPS.find((g) => g === role) ?? "vast";

/** De categorieën die je per post kunt kiezen. Sparen hoort daar niet bij: dat bepaalt de hoofdpost. */
export const ITEM_CATEGORIES = ["vast", "reservering", "onderhoud", "buffer"] as const satisfies readonly SectionGroup[];
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export const isItemCategory = (value: unknown): value is ItemCategory => ITEM_CATEGORIES.some((c) => c === value);

/** Onder welk kopje een post telt: zijn eigen categorie, of anders die van zijn hoofdpost. */
export function itemGroup(item: { category?: string | null }, section: Pick<BudgetSectionRow, "type" | "role">): SectionGroup {
  const own = sectionGroup(section.role);
  if (section.type !== "uitgaven" || own === "sparen") return own;
  return isItemCategory(item.category) ? item.category : own;
}

/** Wat er bewaard wordt als een post onder dit kopje komt: niets als dat al het kopje van de hoofdpost is. */
export function categoryFor(group: SectionGroup, role: string): ItemCategory | null {
  const own = sectionGroup(role);
  return own === "sparen" || group === own || !isItemCategory(group) ? null : group;
}

/**
 * Het maandbedrag per kopje, zonder schattingen. `split` is waar zodra er naast vaste lasten en sparen nog een kopje
 * in gebruik is; daarvóór blijft de pagina de gewone, onverdeelde lijst met uitgaven.
 */
export function groupTotals(
  sections: Pick<BudgetSectionRow, "id" | "type" | "role">[],
  items: (BudgetAmount & { section_id: string; category?: string | null; is_estimate: boolean })[],
  month: number,
) {
  const totals: Record<SectionGroup, number> = { vast: 0, reservering: 0, onderhoud: 0, buffer: 0, sparen: 0 };
  const expenses = new Map(sections.filter((s) => s.type === "uitgaven").map((s) => [s.id, s]));
  const present = new Set<SectionGroup>([...expenses.values()].map((s) => sectionGroup(s.role)));
  for (const item of items) {
    const section = expenses.get(item.section_id);
    if (!section || item.is_estimate) continue;
    const group = itemGroup(item, section);
    present.add(group);
    totals[group] += plannedInMonth(item, month);
  }
  return { totals, present, split: present.has("reservering") || present.has("onderhoud") || present.has("buffer") };
}

/** Kleuren voor de donutgrafiek op Overzicht — hoofdposten zijn nu vrij benoembaar, dus op volgorde toegekend i.p.v. op naam. */
export const SECTION_PALETTE = ["#149a5e", "#2f6fb0", "#3f9142", "#9c3f7a", "#2b6f66", "#d99b52"];

/**
 * De nieuwe volgorde van alle hoofdposten van één soort. Elk kopje houdt zijn eigen volgorde, dus
 * een hoofdpost schuift alleen langs hoofdposten uit zijn eigen groep. Verandert er niets, dan is het resultaat null.
 */
export function moveSection(sections: { id: string; role: string }[], id: string, direction: "up" | "down"): string[] | null {
  const current = sections.find((s) => s.id === id);
  if (!current) return null;
  const idsOf = (group: SectionGroup) => sections.filter((s) => sectionGroup(s.role) === group).map((s) => s.id);
  const own = sectionGroup(current.role);
  const before = idsOf(own);
  const moved = moveInOrder(before, id, direction);
  if (moved === before) return null;
  return SECTION_GROUPS.flatMap((group) => (group === own ? moved : idsOf(group)));
}

/** Posten in de zelf gekozen volgorde. Zonder plek (nieuw, of nooit versleept) staan ze onderaan, op aanmaakdatum. */
export function sortItems<T extends { sort_order?: number | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sort_order ?? Infinity) === (b.sort_order ?? Infinity) ? 0 : (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity));
}

/** Zet een post in een hoofdpost, vóór `beforeId` of (bij null) onderaan. */
export function placeItem<T extends { id: string; section_id: string }>(items: T[], id: string, sectionId: string, beforeId: string | null): T[] {
  const item = items.find((i) => i.id === id);
  if (!item || beforeId === id) return items;
  const rest = items.filter((i) => i.id !== id);
  const index = beforeId ? rest.findIndex((i) => i.id === beforeId) : -1;
  const at = index < 0 ? rest.length : index;
  return [...rest.slice(0, at), { ...item, section_id: sectionId }, ...rest.slice(at)];
}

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
