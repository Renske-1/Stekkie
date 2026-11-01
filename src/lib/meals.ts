import { addDays } from "./format";

const MAX_ITEMS = 40;
const MAX_NAME = 80;

/** Splitst een tekst met ingrediënten (gescheiden door komma's, puntkomma's of regels) in losse namen, zonder dubbele. */
export function parseIngredients(text: string | null | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of (text ?? "").split(/[,;\n]+/)) {
    const name = part.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    result.push(name);
    if (result.length >= MAX_ITEMS) break;
  }
  return result;
}

/** Wat er nog op de lijst moet: de ingrediënten die er nog niet op staan (hoofdletters maken niet uit). */
export function newIngredients(wanted: string[], alreadyOnList: string[]): string[] {
  const have = new Set(alreadyOnList.map((n) => n.trim().toLowerCase()));
  return wanted.filter((name) => !have.has(name.toLowerCase()));
}

/** De maandag van de week waarin een datum valt, "YYYY-MM-DD". */
export function weekMonday(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, day === 0 ? -6 : 1 - day);
}

/** De zeven dagen van een week, vanaf de maandag. */
export const weekDates = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));
