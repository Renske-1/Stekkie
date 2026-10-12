export type SplitSettings = {
  person1_income: number;
  person2_income: number;
  method: "inkomen" | "gelijk";
};

export type LedgerEntry = {
  amount: number;
  paid_by: "person1" | "person2";
  /** Ontbreekt bij oude rijen (voor de migratie): dat zijn gewone uitgaven. */
  kind?: "uitgave" | "verrekening";
};

export type LedgerBalance = {
  share1: number;
  paid1: number;
  paid2: number;
  totalPaid: number;
  /** > 0: persoon 1 heeft per saldo te veel betaald (persoon 2 is dat schuldig); < 0: andersom. */
  saldo: number;
  /** Wie er moet terugbetalen om quitte te staan, en hoeveel. Null als het saldo (bijna) nul is. */
  settle: { payer: "person1" | "person2"; amount: number } | null;
};

export function shareOfPerson1(split: SplitSettings) {
  const total = split.person1_income + split.person2_income;
  return split.method === "gelijk" || total <= 0 ? 0.5 : split.person1_income / total;
}

/**
 * Rekent het saldo uit van de gedeelde uitgaven. Gewone uitgaven worden volgens de verdeling gedeeld;
 * een verrekening is een betaling van de ene persoon aan de andere en verkleint (of vergroot) het saldo.
 */
export function computeLedgerBalance(entries: LedgerEntry[], split: SplitSettings): LedgerBalance {
  const share1 = shareOfPerson1(split);
  const sum = (kind: "uitgave" | "verrekening", person: "person1" | "person2") =>
    entries
      .filter((e) => (e.kind ?? "uitgave") === kind && e.paid_by === person)
      .reduce((total, e) => total + Number(e.amount), 0);

  const paid1 = sum("uitgave", "person1");
  const paid2 = sum("uitgave", "person2");
  const totalPaid = paid1 + paid2;

  const saldo = paid1 - totalPaid * share1 + sum("verrekening", "person1") - sum("verrekening", "person2");
  const rounded = Math.round(saldo * 100) / 100;

  return {
    share1,
    paid1,
    paid2,
    totalPaid,
    saldo: rounded,
    settle: Math.abs(rounded) < 0.01 ? null : { payer: rounded > 0 ? "person2" : "person1", amount: Math.abs(rounded) },
  };
}
