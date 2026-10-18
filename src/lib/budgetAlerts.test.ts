import { describe, expect, it } from "vitest";
import type { BudgetBar } from "./huishoudboekje";
import { budgetAlerts, statementAlert } from "./budgetAlerts";

const bar = (over: Partial<BudgetBar>): BudgetBar => ({ sectionId: "s1", label: "Boodschappen", planned: 400, spent: 100, left: 300, ratio: 0.25, status: "ruim", ...over });

describe("budgetAlerts", () => {
  it("meldt een hoofdpost die bijna op is", () => {
    const [a] = budgetAlerts([bar({ spent: 350, left: 50, ratio: 0.875, status: "bijna" })], "2026-10");
    expect(a.id).toBe("budget-bijna-s1-2026-10");
    expect(a.message).toMatch(/Boodschappen: 88% van je budget is op, nog .*50/);
  });

  it("meldt een hoofdpost die over het budget is", () => {
    const [a] = budgetAlerts([bar({ spent: 445, left: -45, ratio: 1.11, status: "over" })], "2026-10");
    expect(a.id).toBe("budget-over-s1-2026-10");
    expect(a.message).toMatch(/boven je budget/);
    expect(a.message).toMatch(/45/);
  });

  it("zwijgt bij ruim budget of een post zonder budget", () => {
    expect(budgetAlerts([bar({}), bar({ sectionId: "s2", status: "geen-budget", planned: 0 })], "2026-10")).toEqual([]);
  });
});

describe("statementAlert", () => {
  it("herinnert als er deze maand nog niets is ingelezen en de maand een week oud is", () => {
    expect(statementAlert("2026-09-28", "2026-10-09")?.id).toBe("afschrift-2026-10");
  });

  it("wacht de eerste week af", () => {
    expect(statementAlert("2026-09-28", "2026-10-05")).toBeNull();
  });

  it("zwijgt als er deze maand al iets is, of nog nooit iets is ingelezen", () => {
    expect(statementAlert("2026-10-02", "2026-10-20")).toBeNull();
    expect(statementAlert(null, "2026-10-20")).toBeNull();
  });
});
