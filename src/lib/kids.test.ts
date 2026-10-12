import { describe, expect, it } from "vitest";
import {
  allowanceStatus,
  approvedBalance,
  freeBalance,
  goalProgress,
  goalSaved,
  jobAmount,
  kidEmailCandidates,
  monthlyCost,
  nextBirthday,
  normalizeUsername,
  pendingIncome,
  subscriptionsMonthly,
} from "./kids";

const tx = (amount: number, status: "in_afwachting" | "goedgekeurd" | "afgewezen") => ({ amount, status });

describe("saldo", () => {
  it("telt alleen goedgekeurde boekingen mee", () => {
    const list = [tx(5, "goedgekeurd"), tx(-1.5, "goedgekeurd"), tx(10, "in_afwachting"), tx(3, "afgewezen")];
    expect(approvedBalance(list)).toBe(3.5);
    expect(pendingIncome(list)).toBe(10);
  });

  it("rekent vrij geld als saldo min spaarpotjes, zonder afrondingsfouten", () => {
    expect(freeBalance([tx(0.3, "goedgekeurd"), tx(0.6, "goedgekeurd")], [{ amount: 0.2 }])).toBe(0.7);
  });

  it("telt per spaarpotje, inclusief opnames", () => {
    const deposits = [
      { goal_id: "a", amount: 10 },
      { goal_id: "a", amount: -4 },
      { goal_id: "b", amount: 7 },
    ];
    expect(goalSaved(deposits, "a")).toBe(6);
  });

  it("rekent een bijbaan uit uren x uurloon of een vast bedrag", () => {
    expect(jobAmount({ hours: 3, rate: 7.5, amount: null })).toBe(22.5);
    expect(jobAmount({ hours: null, rate: null, amount: 12 })).toBe(12);
    expect(jobAmount({ hours: null, rate: null, amount: null })).toBe(0);
  });
});

describe("goalProgress", () => {
  it("geeft het percentage en wat er nog ontbreekt", () => {
    const p = goalProgress(100, 25, null, "2026-10-13");
    expect(p).toMatchObject({ pct: 25, remaining: 75, reached: false, perWeek: null });
  });

  it("rekent uit hoeveel per week er gespaard moet worden", () => {
    const p = goalProgress(100, 40, "2026-11-10", "2026-10-13"); // 28 dagen = 4 weken
    expect(p.daysLeft).toBe(28);
    expect(p.perWeek).toBe(15);
  });

  it("herkent een bereikt doel en een verlopen datum", () => {
    expect(goalProgress(50, 50, "2026-10-01", "2026-10-13")).toMatchObject({ reached: true, overdue: false });
    expect(goalProgress(50, 10, "2026-10-01", "2026-10-13")).toMatchObject({ overdue: true, perWeek: null });
  });
});

describe("nextBirthday", () => {
  it("geeft vandaag terug als iemand vandaag jarig is", () => {
    expect(nextBirthday({ month: 10, day: 13, year: 2015 }, "2026-10-13")).toEqual({
      date: "2026-10-13",
      daysUntil: 0,
      turning: 11,
    });
  });

  it("schuift naar volgend jaar als de verjaardag geweest is", () => {
    expect(nextBirthday({ month: 3, day: 5, year: null }, "2026-10-13")).toEqual({
      date: "2027-03-05",
      daysUntil: 143,
      turning: null,
    });
  });

  it("viert 29 februari op 28 februari in een gewoon jaar", () => {
    expect(nextBirthday({ month: 2, day: 29, year: 2016 }, "2026-10-13").date).toBe("2027-02-28");
    expect(nextBirthday({ month: 2, day: 29, year: 2016 }, "2027-10-13").date).toBe("2028-02-29");
  });
});

describe("abonnementen", () => {
  it("rekent alles om naar een bedrag per maand", () => {
    expect(monthlyCost(12, "jaar")).toBe(1);
    expect(monthlyCost(3, "week")).toBe(13);
    expect(subscriptionsMonthly([{ amount: 5, period: "maand" }, { amount: 24, period: "jaar" }])).toBe(7);
  });
});

describe("zakgeld", () => {
  it("is niet verschuldigd zonder ingesteld bedrag", () => {
    expect(allowanceStatus(null, "week", null, "2026-10-13")).toEqual({ due: false, nextDate: null });
  });

  it("is meteen verschuldigd als er nog niets is uitbetaald", () => {
    expect(allowanceStatus(5, "week", null, "2026-10-13").due).toBe(true);
  });

  it("rekent de volgende week- en maanddatum", () => {
    expect(allowanceStatus(5, "week", "2026-10-06", "2026-10-12")).toEqual({ due: false, nextDate: "2026-10-13" });
    expect(allowanceStatus(5, "week", "2026-10-06", "2026-10-13").due).toBe(true);
    expect(allowanceStatus(20, "maand", "2026-01-31", "2026-02-27")).toEqual({ due: false, nextDate: "2026-02-28" });
  });
});

describe("gebruikersnaam", () => {
  it("accepteert en normaliseert een geldige naam", () => {
    expect(normalizeUsername("  Emma.2015 ")).toEqual({ ok: true, username: "emma.2015" });
  });

  it("weigert te korte, spaties, @ en vreemde tekens", () => {
    for (const bad of ["ab", "emma jansen", "emma@mail.nl", "-emma", "a".repeat(21), "émma"]) {
      expect(normalizeUsername(bad).ok).toBe(false);
    }
  });

  it("maakt een e-mailadres dat nooit een ander account raakt", () => {
    expect(kidEmailCandidates("emma")[0]).toBe("emma@kind.stekkie.example.com");
  });
});
