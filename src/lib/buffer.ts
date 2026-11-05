export type BufferVerdict = "geen" | "dun" | "opbouwen" | "goed" | "ruim";

/** Hoeveel maanden aan vaste lasten je spaargeld dekt; null als er geen vaste lasten zijn om mee te rekenen. */
export function bufferMonths(savings: number, monthlyExpenses: number): number | null {
  if (!(monthlyExpenses > 0)) return null;
  return Math.max(0, savings) / monthlyExpenses;
}

/** De gangbare richtlijn is een buffer van drie tot zes maanden aan vaste lasten. */
export function bufferVerdict(months: number): BufferVerdict {
  if (months < 0.05) return "geen";
  if (months < 1) return "dun";
  if (months < 3) return "opbouwen";
  if (months <= 6) return "goed";
  return "ruim";
}
