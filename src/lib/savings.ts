type SavingsGoalRow = {
  month: string;
  end_balance: number | null;
};

/** Geeft de bekende (ingevulde) maandsaldi terug, voor een spaarsaldo-trendgrafiek. */
export function knownSavingsBalanceSeries(rows: SavingsGoalRow[]) {
  return rows
    .filter((r) => r.end_balance != null)
    .map((r) => ({ month: r.month, balance: Number(r.end_balance) }));
}
