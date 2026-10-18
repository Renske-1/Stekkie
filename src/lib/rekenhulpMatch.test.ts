import { describe, expect, it } from "vitest";
import { matchBudgetItems } from "./rekenhulpMatch";

const item = (name: string, amount: number, frequency = "maand", extra = {}) => ({ name, amount, frequency, ...extra });

describe("matchBudgetItems", () => {
  it("koppelt posten op naam en telt ze op", () => {
    const m = matchBudgetItems([item("Gas", 90), item("Stroom", 80), item("Albert Heijn", 400), item("Lidl", 100), item("Zorgverzekering", 320)]);
    expect(m.gas.amount).toBe(90);
    expect(m.stroom.amount).toBe(80);
    expect(m.boodschappen).toEqual({ amount: 500, names: ["Albert Heijn", "Lidl"] });
    expect(m.zorg.amount).toBe(320);
    expect(m.verzekeringen).toBeUndefined();
  });

  it("rekent jaar- en kwartaalposten om naar een maandbedrag", () => {
    const m = matchBudgetItems([item("Inboedelverzekering", 120, "jaar"), item("Afvalstoffenheffing", 300, "kwartaal")]);
    expect(m.verzekeringen.amount).toBe(10);
    expect(m.gemeente.amount).toBe(100);
  });

  it("slaat schattingen, onbekende posten en gecombineerde energie over", () => {
    const m = matchBudgetItems([item("Gas", 90, "maand", { is_estimate: true }), item("Hobby", 50), item("Energie", 200)]);
    expect(m).toEqual({});
  });

  it("houdt auto- en reisverzekeringen buiten de overige verzekeringen", () => {
    const m = matchBudgetItems([item("Autoverzekering", 60), item("Reisverzekering", 10), item("Aansprakelijkheid", 5)]);
    expect(m.verzekeringen).toEqual({ amount: 5, names: ["Aansprakelijkheid"] });
  });

  it("scheidt mobiel van internet en water van waterschap", () => {
    const m = matchBudgetItems([item("Mobiele telefoon", 25), item("Internet en tv", 60), item("Waterschap", 30), item("Water", 25)]);
    expect(m.mobiel.amount).toBe(25);
    expect(m.internet.amount).toBe(60);
    expect(m.water.amount).toBe(25);
  });
});
