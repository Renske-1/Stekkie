/** De notitie bij de inleg in het spaarpotje; ook daaraan zien we later of een periode al is afgesloten. */
export const closingLabel = (periodName: string) => `overschot ${periodName}`;

export const MIN_SURPLUS = 10;

/**
 * Wat er van een periode is overgebleven om opzij te zetten (hele euro's, naar beneden afgerond): wat er binnenkwam
 * min alles wat eruit ging, sparen meegerekend. Null als er geen afschrift is ingelezen, geen inkomen is gezien of er
 * te weinig over is om het de moeite te maken.
 */
export function closingSurplus(review: { income: number; spent: number; monthsWithData: number }): number | null {
  if (review.monthsWithData === 0 || review.income <= 0) return null;
  const surplus = Math.floor(review.income - review.spent);
  return surplus >= MIN_SURPLUS ? surplus : null;
}
