import { itemGroup, plannedInMonth, SECTION_GROUP_LABEL, type BudgetSectionRow } from "./budget";
import { shiftMonth } from "./format";
import { periodLabelFor } from "./period";

/** De categorieën die een eigen potje hebben: geld dat je opzij zet voor later. */
export const POT_CATEGORIES = ["reservering", "onderhoud", "buffer"] as const;
export type PotCategory = (typeof POT_CATEGORIES)[number];
export const isPotCategory = (value: unknown): value is PotCategory => POT_CATEGORIES.some((c) => c === value);

export type PotRow = { category: string; start_date: string; started_at: string; start_amount: number | string };
/** Met `month` ("YYYY-MM"): wat er in die maand is bijgekomen, vastgelegd na afloop. Zonder: zelf bijgestort of eruit gehaald. */
export type PotEntryRow = { id: string; category: string; month: string | null; date: string; amount: number | string; note: string | null; created_at: string };

type Item = { id: string; section_id: string; name: string; amount: number | string; frequency: string; months?: number[] | null; is_estimate: boolean; category?: string | null };
type Section = Pick<BudgetSectionRow, "id" | "label" | "type" | "role">;
type Bank = { date: string; amount: number | string; status: string; item_id?: string | null; counterparty?: string | null; created_at: string };
type Cost = { date: string; amount: number | string; category: string; description?: string | null; item_id?: string | null; kind?: string | null; created_at: string };

export type PotMove = { key: string; date: string; label: string; amount: number; /** Alleen zelf ingevoerde bedragen zijn te verwijderen. */ entryId?: string };

export type Pot = {
  category: PotCategory;
  label: string;
  /** Wat er deze maand volgens Vast budget bij komt. */
  perMonth: number;
  /** Null zolang het potje niet wordt bijgehouden. */
  state: { balance: number; deposited: number; spent: number; since: string; moves: PotMove[] } | null;
};

// "+ 0" maakt van min nul gewoon nul; anders staat er "€ -0,00" op het scherm.
const cents = (value: number) => Math.round(value * 100) / 100 + 0;
const normalize = (text: string) => text.trim().toLowerCase();

/** Wat er per categorie volgens Vast budget bij komt in een maand (schattingen tellen niet mee). */
export function plannedPerPot(sections: Section[], items: Item[], month: string): Record<PotCategory, number> {
  const totals: Record<PotCategory, number> = { reservering: 0, onderhoud: 0, buffer: 0 };
  const byId = new Map(sections.map((s) => [s.id, s]));
  for (const item of items) {
    const section = byId.get(item.section_id);
    if (!section || section.type !== "uitgaven" || item.is_estimate) continue;
    const group = itemGroup(item, section);
    if (isPotCategory(group)) totals[group] += plannedInMonth(item, Number(month.slice(5)));
  }
  return { reservering: cents(totals.reservering), onderhoud: cents(totals.onderhoud), buffer: cents(totals.buffer) };
}

/** De maanden waarin er iets bij komt: vanaf de maand na de start tot en met `current`. In het startbedrag zit de startmaand al. */
export function potMonths(startDate: string, current: string, startDay: number): string[] {
  const months: string[] = [];
  for (let m = shiftMonth(periodLabelFor(startDate, startDay), 1); m <= current; m = shiftMonth(m, 1)) months.push(m);
  return months;
}

/** Telt voor dit potje alleen wat er na de start is gebeurd; op de startdag zelf beslist het moment van invoeren. */
const isAfterStart = (pot: PotRow, row: { date: string; created_at: string }) =>
  row.date > pot.start_date || (row.date === pot.start_date && Date.parse(row.created_at) > Date.parse(pot.started_at));

export function computePots(input: {
  sections: Section[];
  items: Item[];
  pots: PotRow[];
  entries: PotEntryRow[];
  bank: Bank[];
  costs: Cost[];
  /** De lopende maand, "YYYY-MM". */
  current: string;
  startDay: number;
}): Pot[] {
  const { sections, items, current, startDay } = input;
  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const expenseLabels = new Set(sections.filter((s) => s.type === "uitgaven").map((s) => normalize(s.label)));
  const groupOf = (itemId: string | null | undefined) => {
    const item = itemId ? itemById.get(itemId) : undefined;
    const section = item && sectionById.get(item.section_id);
    return section && section.type === "uitgaven" ? itemGroup(item, section) : null;
  };

  // Wat aan een post hangt, telt bij de categorie van die post. Wat als onvoorzien is geboekt, telt bij Onvoorzien.
  const spending = [
    ...input.bank
      .filter((t) => t.status === "vast" || t.status === "onvoorzien")
      .map((t, i) => ({
        key: `b${i}`,
        date: t.date,
        created_at: t.created_at,
        amount: Number(t.amount),
        label: itemById.get(t.item_id ?? "")?.name ?? t.counterparty ?? "Bankregel",
        category: t.status === "onvoorzien" ? "buffer" : groupOf(t.item_id),
      })),
    ...input.costs.map((c, i) => ({
      key: `c${i}`,
      date: c.date,
      created_at: c.created_at,
      amount: -Number(c.amount),
      label: c.description || itemById.get(c.item_id ?? "")?.name || c.category,
      category: c.item_id ? groupOf(c.item_id) : c.kind !== "boekje" && !expenseLabels.has(normalize(c.category)) ? "buffer" : null,
    })),
  ];

  const planned = new Map<string, Record<PotCategory, number>>();
  const plannedIn = (month: string) => {
    if (!planned.has(month)) planned.set(month, plannedPerPot(sections, items, month));
    return planned.get(month)!;
  };

  return POT_CATEGORIES.map((category) => {
    const base = { category, label: SECTION_GROUP_LABEL[category], perMonth: plannedIn(current)[category] };
    const pot = input.pots.find((p) => p.category === category);
    if (!pot) return { ...base, state: null };

    const entries = input.entries.filter((e) => e.category === category);
    const saved = new Map(entries.filter((e) => e.month).map((e) => [e.month!, Number(e.amount)]));
    const deposits: PotMove[] = potMonths(pot.start_date, current, startDay)
      .map((month) => ({ key: month, date: `${month}-${String(startDay).padStart(2, "0")}`, label: "Volgens Vast budget", amount: cents(saved.get(month) ?? plannedIn(month)[category]) }))
      .filter((m) => m.amount !== 0);
    const own: PotMove[] = entries
      .filter((e) => !e.month && isAfterStart(pot, e))
      .map((e) => ({ key: e.id, entryId: e.id, date: e.date, label: e.note || (Number(e.amount) >= 0 ? "Zelf bijgestort" : "Zelf eruit gehaald"), amount: Number(e.amount) }));
    const spent: PotMove[] = spending
      .filter((s) => s.category === category && isAfterStart(pot, s))
      .map(({ key, date, label, amount }) => ({ key, date, label, amount }));

    const sum = (moves: PotMove[]) => moves.reduce((total, m) => total + m.amount, 0);
    const start: PotMove = { key: "start", date: pot.start_date, label: "Begonnen met", amount: Number(pot.start_amount) };
    const moves = [...deposits, ...own, ...spent].sort((a, b) => b.date.localeCompare(a.date));
    return {
      ...base,
      state: {
        balance: cents(start.amount + sum(moves)),
        deposited: cents(sum(deposits) + sum(own.filter((m) => m.amount > 0))),
        spent: cents(-sum(spent) - sum(own.filter((m) => m.amount < 0))),
        since: pot.start_date,
        moves: [...moves, start],
      },
    };
  });
}

/** Afgelopen maanden waarvan nog niet is vastgelegd wat er bij kwam. Zo verandert een later aangepast budget het verleden niet. */
export function monthsToSave(input: { pots: PotRow[]; entries: Pick<PotEntryRow, "category" | "month">[]; sections: Section[]; items: Item[]; current: string; startDay: number }) {
  const known = new Set(input.entries.filter((e) => e.month).map((e) => `${e.category} ${e.month}`));
  return input.pots.flatMap((pot) =>
    potMonths(pot.start_date, shiftMonth(input.current, -1), input.startDay)
      .filter((month) => isPotCategory(pot.category) && !known.has(`${pot.category} ${month}`))
      .map((month) => ({
        category: pot.category,
        month,
        date: `${month}-${String(input.startDay).padStart(2, "0")}`,
        amount: plannedPerPot(input.sections, input.items, month)[pot.category as PotCategory],
      })),
  );
}
