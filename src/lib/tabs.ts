export type PageTab = { href: string; label: string; /** Paginasleutel: een verborgen onderdeel (zie Modules) verdwijnt ook als tabblad. */ key?: string };

/** Tabbladen van het Huishoudboekje: wat je deze maand uitgeeft, je afschriften, terugkijken en extra inkomsten. */
export const BOEKJE_TABS: PageTab[] = [
  { href: "/dashboard/huishoudboekje", label: "Deze maand" },
  { href: "/dashboard/bank", label: "Afschrift" },
  { href: "/dashboard/terugblik", label: "Terugblik" },
  { href: "/dashboard/extra-inkomsten", label: "Extra inkomsten", key: "extra-inkomsten" },
];

/** Tabbladen van Vast budget: je eigen budget en wat voor jouw huishouden normaal is. */
export const BUDGET_TABS: PageTab[] = [
  { href: "/dashboard/budget", label: "Mijn budget" },
  { href: "/dashboard/rekenhulp", label: "Wat is normaal?" },
];

/** De tabbladen zonder de onderdelen die iemand heeft uitgezet. */
export function visibleTabs(tabs: PageTab[], hiddenPages: string[] | null | undefined): PageTab[] {
  const hidden = new Set(hiddenPages ?? []);
  return tabs.filter((t) => !t.key || !hidden.has(t.key));
}
