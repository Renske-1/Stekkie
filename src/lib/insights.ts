export type MoverInput = { label: string; current: number; history: number[] };

export type Mover = { label: string; current: number; average: number; diff: number; pct: number };

const MIN_AVERAGE = 25;
const MIN_DIFF = 20;
const MIN_PCT = 15;
const SHOWN = 3;

/**
 * Welke hoofdposten deze periode opvallend hoger of lager uitkwamen dan gemiddeld in de periodes ervoor. Een verschil
 * telt pas mee bij minstens twee eerdere periodes, een gemiddelde van € 25, een verschil van € 20 en 15%: kleine
 * schommelingen zijn geen nieuws.
 */
export function findMovers(rows: MoverInput[]): { up: Mover[]; down: Mover[] } {
  const movers: Mover[] = [];
  for (const row of rows) {
    if (row.history.length < 2) continue;
    const average = row.history.reduce((sum, v) => sum + v, 0) / row.history.length;
    if (average < MIN_AVERAGE) continue;
    const diff = row.current - average;
    const pct = (diff / average) * 100;
    if (Math.abs(diff) < MIN_DIFF || Math.abs(pct) < MIN_PCT) continue;
    movers.push({ label: row.label, current: row.current, average, diff, pct });
  }
  const bySize = (a: Mover, b: Mover) => Math.abs(b.diff) - Math.abs(a.diff);
  return {
    up: movers.filter((m) => m.diff > 0).sort(bySize).slice(0, SHOWN),
    down: movers.filter((m) => m.diff < 0).sort(bySize).slice(0, SHOWN),
  };
}
