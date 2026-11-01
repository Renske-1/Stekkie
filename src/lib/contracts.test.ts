import { describe, expect, it } from "vitest";
import { contractReminders, contractStatus, sortContracts, totalMonthlyCost, type Contract } from "./contracts";

const contract = (over: Partial<Contract> & { id: string }): Contract => ({
  name: over.id,
  provider: null,
  category: "overig",
  monthly_cost: null,
  end_date: null,
  notice_days: 30,
  auto_renews: true,
  notes: null,
  ...over,
});

const TODAY = "2026-10-18";

describe("contractStatus", () => {
  it("zonder einddatum is er niets te berekenen", () => {
    expect(contractStatus(contract({ id: "a" }), TODAY)).toEqual({ level: "geen-datum", deadline: null, daysToDeadline: null, daysToEnd: null });
  });

  it("rekent de laatste opzegdag uit de einddatum en de opzegtermijn", () => {
    const s = contractStatus(contract({ id: "a", end_date: "2026-12-31", notice_days: 30 }), TODAY);
    expect(s.deadline).toBe("2026-12-01");
    expect(s.daysToDeadline).toBe(44);
    expect(s.level).toBe("binnenkort");
  });

  it("kent de niveaus", () => {
    const level = (end: string, notice = 30) => contractStatus(contract({ id: "a", end_date: end, notice_days: notice }), TODAY).level;
    expect(level("2026-11-30")).toBe("nu");
    expect(level("2026-12-31")).toBe("binnenkort");
    expect(level("2027-06-30")).toBe("later");
    expect(level("2026-11-05")).toBe("gemist");
    expect(level("2026-10-01")).toBe("verstreken");
    expect(level("2026-10-18", 0)).toBe("nu");
  });
});

describe("sortContracts", () => {
  it("zet wat het eerst aandacht nodig heeft bovenaan", () => {
    const list = [
      contract({ id: "zonder" }),
      contract({ id: "later", end_date: "2027-09-01" }),
      contract({ id: "nu", end_date: "2026-11-20" }),
      contract({ id: "voorbij", end_date: "2026-09-01" }),
      contract({ id: "binnenkort", end_date: "2027-01-10" }),
    ];
    expect(sortContracts(list, TODAY).map((c) => c.id)).toEqual(["nu", "binnenkort", "later", "voorbij", "zonder"]);
  });
});

describe("contractReminders", () => {
  it("herinnert binnen 45 dagen voor de laatste opzegdag", () => {
    const [r] = contractReminders([contract({ id: "e", name: "Energie", end_date: "2026-12-01", notice_days: 30 })], TODAY);
    expect(r.message).toMatch(/Energie.*1 november.*nog 14 dagen/);
    expect(r.id).toBe("contract-e-2026-12-01-21");
    expect(r.href).toBe("/dashboard/contracten");
  });

  it("geeft een nieuwe melding als het dichterbij komt", () => {
    const c = contract({ id: "e", end_date: "2026-12-15", notice_days: 30 });
    expect(contractReminders([c], "2026-10-20")[0].id).toMatch(/-45$/);
    expect(contractReminders([c], "2026-10-27")[0].id).toMatch(/-21$/);
    expect(contractReminders([c], "2026-11-10")[0].id).toMatch(/-7$/);
  });

  it("zwijgt als het nog ver weg is, al voorbij is of geen datum heeft", () => {
    expect(contractReminders([contract({ id: "a", end_date: "2027-06-01" })], TODAY)).toEqual([]);
    expect(contractReminders([contract({ id: "b", end_date: "2026-11-05" })], TODAY)).toEqual([]);
    expect(contractReminders([contract({ id: "c" })], TODAY)).toEqual([]);
  });

  it("noemt vandaag als de laatste dag nu is", () => {
    expect(contractReminders([contract({ id: "d", name: "Internet", end_date: "2026-11-17", notice_days: 30 })], TODAY)[0].message).toMatch(/vandaag/);
  });
});

describe("totalMonthlyCost", () => {
  it("telt de maandbedragen op", () => {
    expect(totalMonthlyCost([{ monthly_cost: 12.5 }, { monthly_cost: null }, { monthly_cost: 30 }])).toBe(42.5);
  });
});

describe("garanties", () => {
  it("herinnert met een eigen tekst", () => {
    const [r] = contractReminders([contract({ id: "w", name: "Wasmachine", category: "garantie", end_date: "2026-11-10", notice_days: 0, auto_renews: false })], TODAY);
    expect(r.message).toMatch(/^Garantie: Wasmachine loopt op 10 november .*af/);
    expect(r.message).not.toMatch(/opzeggen/);
  });
});
