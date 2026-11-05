import { describe, expect, it } from "vitest";
import { bucketPlan } from "./savingsGoal";

const TODAY = "2026-11-05";

describe("bucketPlan", () => {
  it("geeft niets zonder doelbedrag", () => {
    expect(bucketPlan(null, 100, "2027-06-01", TODAY)).toBeNull();
    expect(bucketPlan(0, 100, null, TODAY)).toBeNull();
  });

  it("rekent per maand uit wat er nog nodig is", () => {
    // 1 juni 2027 is 208 dagen verder: 7 maanden.
    const plan = bucketPlan(1400, 200, "2027-06-01", TODAY)!;
    expect(plan.remaining).toBe(1200);
    expect(plan.months).toBe(7);
    expect(plan.perMonth).toBeCloseTo(1200 / 7, 5);
    expect(plan.reached).toBe(false);
    expect(plan.overdue).toBe(false);
  });

  it("telt minstens één maand, ook als de datum bijna is", () => {
    expect(bucketPlan(500, 0, "2026-11-10", TODAY)).toMatchObject({ months: 1, perMonth: 500 });
  });

  it("herkent een gehaald doel", () => {
    expect(bucketPlan(500, 500, "2027-06-01", TODAY)).toMatchObject({ reached: true, remaining: 0, perMonth: null });
    expect(bucketPlan(500, 650, null, TODAY)).toMatchObject({ reached: true });
  });

  it("herkent een verlopen streefdatum", () => {
    expect(bucketPlan(500, 100, "2026-10-01", TODAY)).toMatchObject({ overdue: true, remaining: 400, perMonth: null });
  });

  it("geeft zonder datum alleen wat er nog nodig is", () => {
    expect(bucketPlan(500, 100, null, TODAY)).toMatchObject({ remaining: 400, months: null, perMonth: null, reached: false });
  });
});
