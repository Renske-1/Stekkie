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

export const BUDGET_SECTIONS = [
  "inkomen",
  "sparen",
  "huishouden",
  "wonen",
  "vervoer",
  "verzekeringen",
  "persoonlijk",
  "reservering",
] as const;

export type BudgetSection = (typeof BUDGET_SECTIONS)[number];

export const BUDGET_SECTION_LABEL: Record<BudgetSection, string> = {
  inkomen: "Inkomen",
  sparen: "Sparen",
  huishouden: "Huishouden",
  wonen: "Wonen",
  vervoer: "Vervoer",
  verzekeringen: "Verzekeringen",
  persoonlijk: "Persoonlijk",
  reservering: "Reserveringsuitgaven",
};

export const EXPENSE_SECTIONS: BudgetSection[] = [
  "huishouden",
  "wonen",
  "vervoer",
  "verzekeringen",
  "persoonlijk",
  "reservering",
];
