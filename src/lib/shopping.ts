export type ListItem = { name: string; note?: string | null };

/** De zoekpagina van Albert Heijn voor een product. Op een telefoon met de app opent die link vaak de app zelf. */
export const ahSearchUrl = (name: string) => `https://www.ah.nl/zoeken?query=${encodeURIComponent(name.trim())}`;

/** De lijst als gewone tekst, om te plakken in de app van je supermarkt of in een bericht. */
export function shoppingListText(items: ListItem[], title = "Boodschappen"): string {
  const lines = items.map((i) => `- ${i.name.trim()}${i.note?.trim() ? ` (${i.note.trim()})` : ""}`);
  return [`${title}:`, ...lines].join("\n");
}
