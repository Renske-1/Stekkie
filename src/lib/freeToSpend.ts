import { itemGroup, plannedInMonth, type BudgetSectionRow } from "./budget";
import { isPotCategory, type PotCategory } from "./pots";

type Section = Pick<BudgetSectionRow, "id" | "label" | "type" | "role">;
type Item = { id: string; section_id: string; amount: number | string; frequency: string; months?: number[] | null; is_estimate: boolean; category?: string | null };
type Bank = { amount: number | string; status: string; section_id: string | null; item_id?: string | null };
type Cost = { amount: number | string; category: string; item_id?: string | null; kind?: string | null };

export type FreeToSpend = {
  /** Wat er na alles overblijft; negatief als je tekortkomt. */
  free: number;
  income: number;
  /** Vaste lasten en wat er in de potjes gaat, volgens Vast budget. */
  expenses: number;
  savings: number;
  /** Wat er boven het plan is uitgegeven, of buiten het plan om. */
  extra: number;
};

// "+ 0" maakt van min nul gewoon nul; anders staat er "€ -0,00" op het scherm.
const cents = (value: number) => Math.round(value * 100) / 100 + 0;
const normalize = (text: string) => text.trim().toLowerCase();

/**
 * Wat je deze maand nog vrij kunt besteden: je inkomen min alles wat al een bestemming heeft. Een vaste last telt dus
 * meteen mee, ook als hij nog afgeschreven moet worden. Geef je aan een post meer uit dan gepland, dan gaat het meerdere
 * eraf; geef je minder uit, dan blijft het geplande bedrag staan. Uitgaven uit een potje dat wordt bijgehouden tellen
 * niet mee: die zijn al opzijgezet. Null zolang er geen inkomen in Vast budget staat.
 */
export function freeToSpend(input: {
  sections: Section[];
  items: Item[];
  /** 1 = januari. */
  month: number;
  /** Bankregels en uitgaven van alleen deze maand. */
  bank: Bank[];
  costs: Cost[];
  trackedPots: PotCategory[];
}): FreeToSpend | null {
  const { sections, items, month } = input;
  const byId = new Map(sections.map((s) => [s.id, s]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const expenseByLabel = new Map(sections.filter((s) => s.type === "uitgaven").map((s) => [normalize(s.label), s.id]));

  const perItem = new Map<string, number>();
  const loose = new Map<string, number>();
  let outside = 0;
  let unforeseen = 0;
  const add = (map: Map<string, number>, key: string, amount: number) => map.set(key, (map.get(key) ?? 0) + amount);
  const book = (itemId: string | null | undefined, sectionId: string | null | undefined, amount: number) => {
    if (itemId && itemById.has(itemId)) add(perItem, itemId, amount);
    else if (sectionId && byId.has(sectionId)) add(loose, sectionId, amount);
    else return false;
    return true;
  };

  for (const t of input.bank) {
    const amount = Number(t.amount);
    if (t.status === "onvoorzien") unforeseen -= amount;
    if (t.status !== "vast") continue;
    const sectionId = itemById.get(t.item_id ?? "")?.section_id ?? t.section_id;
    book(t.item_id, sectionId, byId.get(sectionId ?? "")?.type === "inkomsten" ? amount : -amount);
  }
  for (const c of input.costs) {
    const amount = Number(c.amount);
    if (book(c.item_id, expenseByLabel.get(normalize(c.category)), amount)) continue;
    if (c.kind === "boekje") outside += amount;
    else unforeseen += amount;
  }

  let income = 0;
  let expenses = 0;
  let savings = 0;
  let extra = outside;
  let bufferPlan = 0;
  let bufferSpent = unforeseen;

  for (const section of sections) {
    let planned = 0;
    let committed = 0;
    let actual = loose.get(section.id) ?? 0;
    for (const item of items) {
      if (item.section_id !== section.id) continue;
      const plan = item.is_estimate ? 0 : plannedInMonth(item, month);
      const spent = perItem.get(item.id) ?? 0;
      const group = itemGroup(item, section);
      planned += plan;
      if (section.type === "uitgaven" && group === "buffer") {
        bufferPlan += plan;
        bufferSpent += spent;
        committed += plan;
        continue;
      }
      if (section.type === "uitgaven" && isPotCategory(group) && input.trackedPots.includes(group)) {
        committed += plan;
        continue;
      }
      committed += Math.max(plan, spent);
      actual += spent;
    }
    // Wat alleen aan de subpost hangt, valt eerst binnen het plan van die subpost.
    committed = Math.max(committed, actual);
    if (section.type === "inkomsten") {
      income += committed;
      continue;
    }
    if (section.role === "sparen") savings += planned;
    else expenses += planned;
    extra += committed - planned;
  }
  if (!input.trackedPots.includes("buffer")) extra += Math.max(0, bufferSpent - bufferPlan);

  if (income <= 0.004) return null;
  return { free: cents(income - expenses - savings - extra), income: cents(income), expenses: cents(expenses), savings: cents(savings), extra: cents(extra) };
}
