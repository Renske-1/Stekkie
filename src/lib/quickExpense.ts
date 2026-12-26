import { expenseCategoriesFrom } from "./expenseCategories";

/** Waar een snelle uitgave bij hoort: een post, of alleen een subpost (itemId null). */
export type QuickPost = { key: string; label: string; category: string; itemId: string | null };
export type QuickGroup = { category: string; posts: QuickPost[] };
export type QuickOptions = { top: QuickPost[]; groups: QuickGroup[] };

type Section = { id: string; label: string; type: string; role?: string | null };
type Item = { id: string; name: string; section_id: string };
type Used = { category: string; item_id: string | null };

export const QUICK_TOP = 6;

/** De posten om uit te kiezen, met de meest gebruikte vooraan. Zonder gebruik staan ze in de volgorde van Vast budget. */
export function quickOptions(sections: Section[], items: Item[], used: Used[]): QuickOptions {
  const expenses = sections.filter((s) => s.type === "uitgaven" && s.role !== "sparen" && s.label.trim());
  const post = (category: string, item?: Item): QuickPost => ({ key: item?.id ?? `subpost:${category}`, label: item?.name ?? category, category, itemId: item?.id ?? null });
  const groups: QuickGroup[] = expenses.length
    ? expenses.map((s) => {
        const category = s.label.trim();
        return { category, posts: [...items.filter((i) => i.section_id === s.id).map((i) => post(category, i)), post(category)] };
      })
    : expenseCategoriesFrom([]).map((category) => ({ category, posts: [post(category)] }));

  const all = groups.flatMap((g) => g.posts);
  const byKey = new Map(all.map((p) => [p.key, p]));
  const counts = new Map<string, number>();
  for (const u of used) {
    const key = u.item_id && byKey.has(u.item_id) ? u.item_id : `subpost:${u.category.trim()}`;
    if (byKey.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const ranked = all.filter((p) => counts.has(p.key)).sort((a, b) => counts.get(b.key)! - counts.get(a.key)!);
  // Aanvullen met posten die nog niet gebruikt zijn; een losse subpost alleen als er verder niets is.
  const rest = all.filter((p) => !counts.has(p.key) && (p.itemId || groups.every((g) => g.posts.length === 1)));
  return { top: [...ranked, ...rest].slice(0, QUICK_TOP), groups };
}

/** "12,50", "12.50", "1.250" en "€ 1.250,00" worden een bedrag; al het andere, nul en te grote bedragen niet. */
export function parseAmount(text: string): number | null {
  let t = text.replace(/[€\s]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replaceAll(".", "");
  t = t.replace(",", ".");
  if (!/^\d*\.?\d{0,2}$/.test(t) || !/\d/.test(t)) return null;
  const amount = Number(t);
  return amount > 0 && amount < 100_000_000 ? amount : null;
}

