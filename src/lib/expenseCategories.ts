import type { SupabaseClient } from "@supabase/supabase-js";

/** Is er (nog) geen hoofdpost met uitgaven, dan vallen we hierop terug zodat het formulier nooit leeg is. */
export const DEFAULT_EXPENSE_CATEGORIES = ["Auto", "Huis & tuin", "Gezondheid", "Huisdier", "Kleding", "Overig"];

type SectionLike = { label: string; type: string; role?: string | null };

/** De categorieën voor overige uitgaven: de hoofdposten met uitgaven uit Vast budget (zonder sparen), in dezelfde volgorde. */
export function expenseCategoriesFrom(sections: SectionLike[]): string[] {
  const labels = sections.filter((s) => s.type === "uitgaven" && s.role !== "sparen").map((s) => s.label.trim());
  const unique = labels.filter((l, i) => l && labels.indexOf(l) === i);
  return unique.length > 0 ? unique : DEFAULT_EXPENSE_CATEGORIES;
}

export async function loadExpenseCategories(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("budget_sections").select("label, type, role").order("sort_order").order("created_at", { ascending: true });
  return expenseCategoriesFrom((data ?? []) as SectionLike[]);
}

// Welke hoofdpost past bij wat een bonnetje verraadt ("Auto" bij een tankstation)? Hoofdposten zijn vrij te
// benoemen, dus we zoeken op gangbare namen.
const SYNONYMS: Record<string, RegExp> = {
  Auto: /auto|vervoer|mobiliteit|brandstof/i,
  "Huis & tuin": /huis|tuin|wonen|woning|woon|klus/i,
  Gezondheid: /gezond|zorg|medisch/i,
  Huisdier: /huisdier|dier/i,
  Kleding: /kleding|kleren/i,
};

/** De hoofdpost die het best past bij een gegokte categorie, of null als er niets past. */
export function matchCategory(guess: string, categories: string[]): string | null {
  const exact = categories.find((c) => c.toLowerCase() === guess.toLowerCase());
  if (exact) return exact;
  const pattern = SYNONYMS[guess];
  return pattern ? (categories.find((c) => pattern.test(c)) ?? null) : null;
}
