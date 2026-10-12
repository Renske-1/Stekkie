import { describe, expect, it } from "vitest";
import { computeLedgerBalance, shareOfPerson1 } from "./costSplit";

const gelijk = { person1_income: 0, person2_income: 0, method: "gelijk" as const };

describe("shareOfPerson1", () => {
  it("is 50% bij gelijk verdelen of zonder inkomens", () => {
    expect(shareOfPerson1(gelijk)).toBe(0.5);
    expect(shareOfPerson1({ person1_income: 0, person2_income: 0, method: "inkomen" })).toBe(0.5);
  });

  it("verdeelt naar rato van inkomen", () => {
    expect(shareOfPerson1({ person1_income: 3000, person2_income: 2000, method: "inkomen" })).toBeCloseTo(0.6);
  });
});

describe("computeLedgerBalance", () => {
  it("geeft quitte als niets is uitgegeven", () => {
    const result = computeLedgerBalance([], gelijk);
    expect(result.saldo).toBe(0);
    expect(result.settle).toBeNull();
  });

  it("laat de ander terugbetalen bij gelijk verdelen", () => {
    const result = computeLedgerBalance([{ amount: 100, paid_by: "person1" }], gelijk);
    expect(result.saldo).toBe(50);
    expect(result.settle).toEqual({ payer: "person2", amount: 50 });
  });

  it("houdt rekening met een verdeling naar inkomen", () => {
    const split = { person1_income: 3000, person2_income: 2000, method: "inkomen" as const };
    const result = computeLedgerBalance([{ amount: 100, paid_by: "person2" }], split);
    // Persoon 1 hoort 60% te dragen, dus 60 aan persoon 2 terug te betalen.
    expect(result.settle).toEqual({ payer: "person1", amount: 60 });
  });

  it("komt na een verrekening weer op nul uit", () => {
    const result = computeLedgerBalance(
      [
        { amount: 100, paid_by: "person1" },
        { amount: 50, paid_by: "person2", kind: "verrekening" },
      ],
      gelijk,
    );
    expect(result.saldo).toBe(0);
    expect(result.settle).toBeNull();
  });

  it("telt een verrekening niet mee als uitgave", () => {
    const result = computeLedgerBalance([{ amount: 80, paid_by: "person1", kind: "verrekening" }], gelijk);
    expect(result.totalPaid).toBe(0);
    expect(result.saldo).toBe(80);
  });

  it("rondt het saldo af op centen", () => {
    const result = computeLedgerBalance(
      [
        { amount: 10, paid_by: "person1" },
        { amount: 10, paid_by: "person2" },
      ],
      { person1_income: 1, person2_income: 2, method: "inkomen" },
    );
    // Persoon 1 draagt 1/3 van 20 (6,67) maar betaalde 10: persoon 2 is 3,33 schuldig.
    expect(result.saldo).toBe(3.33);
    expect(result.settle).toEqual({ payer: "person2", amount: 3.33 });
  });
});
