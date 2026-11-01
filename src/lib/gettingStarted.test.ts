import { describe, expect, it } from "vitest";
import { allStepsDone, gettingStartedSteps } from "./gettingStarted";

const none = { modulesChosen: false, budgetItems: 0, bankTransactions: 0, agendaItems: 0, twoFactor: false, lockCode: false };

describe("gettingStartedSteps", () => {
  it("begint met alles nog te doen", () => {
    const steps = gettingStartedSteps(none);
    expect(steps.map((s) => s.key)).toEqual(["modules", "budget", "afschrift", "agenda", "tweestaps", "toegangscode"]);
    expect(steps.every((s) => !s.done)).toBe(true);
    expect(allStepsDone(steps)).toBe(false);
  });

  it("vinkt af wat gedaan is; het budget telt pas bij drie posten", () => {
    const steps = gettingStartedSteps({ ...none, budgetItems: 2, bankTransactions: 5, twoFactor: true });
    expect(steps.find((s) => s.key === "budget")!.done).toBe(false);
    expect(steps.find((s) => s.key === "afschrift")!.done).toBe(true);
    expect(steps.find((s) => s.key === "tweestaps")!.done).toBe(true);
    expect(gettingStartedSteps({ ...none, budgetItems: 3 }).find((s) => s.key === "budget")!.done).toBe(true);
  });

  it("is klaar als alles gedaan is", () => {
    expect(allStepsDone(gettingStartedSteps({ modulesChosen: true, budgetItems: 9, bankTransactions: 1, agendaItems: 1, twoFactor: true, lockCode: true }))).toBe(true);
  });
});
