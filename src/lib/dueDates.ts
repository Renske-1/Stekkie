import { isSeasonal } from "./budget";
import { shiftMonth } from "./format";
import { periodRange } from "./period";

export type DueItemInput = {
  id: string;
  name: string;
  section_id: string;
  amount: number | string;
  frequency: string;
  months?: number[] | null;
  is_estimate?: boolean;
  /** Dag van de maand waarop dit wordt afgeschreven (of binnenkomt). */
  pay_day?: number | null;
};

export type DueBankLine = { date: string; amount: number; item_id: string | null };

/**
 * - "gezien": er staat een ingelezen bankregel bij deze post, dus het is echt gebeurd;
 * - "verstreken": de vaste dag is geweest, dus we nemen aan dat het is afgeschreven;
 * - "komt": de dag moet nog komen.
 */
export type DueStatus = "gezien" | "verstreken" | "komt";

export type DueEntry = {
  id: string;
  name: string;
  amount: number;
  kind: "uitgave" | "inkomst";
  /** De afschrijfdatum in de gevraagde maand, "YYYY-MM-DD". */
  date: string;
  status: DueStatus;
  /** Aantal dagen tot de datum (alleen bij "komt"). */
  daysLeft: number;
  /** De datum van de bankregel (alleen bij "gezien"). */
  seenOn?: string;
};

/** De afschrijfdag in een maand "YYYY-MM": een dag die niet bestaat (31 februari) schuift naar de laatste dag van de maand. */
/**
 * De afschrijfdatum in een periode (label = de maand waarin ze begint). Valt de dag vóór de startdag, dan hoort hij bij
 * het begin van de volgende kalendermaand: met startdag 20 is de 5e van "oktober" dus 5 november.
 */
export function dueDateInPeriod(label: string, payDay: number, startDay = 1) {
  return dueDateInMonth(payDay >= startDay ? label : shiftMonth(label, 1), payDay);
}

export function dueDateInMonth(month: string, payDay: number) {
  const [year, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const day = Math.min(Math.max(Math.round(payDay), 1), last);
  return `${month}-${String(day).padStart(2, "0")}`;
}

/** Of een post met een vaste dag in deze maand (1-12) aan de beurt is. Alleen maandelijkse posten en posten met vaste maanden hebben een vaste dag. */
export function isDueInMonth(item: Pick<DueItemInput, "frequency" | "months" | "pay_day">, monthNumber: number) {
  if (!item.pay_day) return false;
  if (isSeasonal(item)) return item.months!.includes(monthNumber);
  return item.frequency === "maand";
}

function dayDiff(from: string, to: string) {
  return Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000);
}

/**
 * De vaste lasten en inkomsten met een vaste dag die in een maand aan de beurt zijn, op datum, met of ze al zijn
 * afgeschreven. Schattingen tellen niet mee.
 */
export function dueEntriesForMonth(
  items: DueItemInput[],
  sectionTypes: Record<string, string>,
  month: string,
  today: string,
  bankLines: DueBankLine[] = [],
  startDay = 1,
): DueEntry[] {
  const monthNumber = Number(month.slice(5));
  const range = periodRange(month, startDay);
  const entries: DueEntry[] = [];

  for (const item of items) {
    if (item.is_estimate || !isDueInMonth(item, monthNumber)) continue;
    const kind = sectionTypes[item.section_id] === "inkomsten" ? "inkomst" : "uitgave";
    const date = dueDateInPeriod(month, item.pay_day!, startDay);
    const seen = bankLines
      .filter((l) => l.item_id === item.id && l.date >= range.start && l.date <= range.end && (kind === "inkomst" ? l.amount > 0 : l.amount < 0))
      .sort((a, b) => a.date.localeCompare(b.date))[0];

    const status: DueStatus = seen ? "gezien" : today >= date ? "verstreken" : "komt";
    entries.push({
      id: item.id,
      name: item.name,
      amount: Number(item.amount),
      kind,
      date,
      status,
      daysLeft: status === "komt" ? dayDiff(today, date) : 0,
      seenOn: seen?.date,
    });
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}
