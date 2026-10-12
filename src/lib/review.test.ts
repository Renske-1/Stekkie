import { describe, expect, it } from "vitest";
import { computeReview, type ReviewInput } from "./review";

const sections = [
  { id: "boodschappen", label: "Boodschappen", type: "uitgaven" as const },
  { id: "salaris", label: "Salaris", type: "inkomsten" as const },
];

function input(overrides: Partial<ReviewInput> = {}): ReviewInput {
  return {
    period: "2026",
    sections,
    plannedMonthlyBySection: { boodschappen: 400, salaris: 2500 },
    manualUnexpected: [],
    transactions: [
      { date: "2026-01-05", amount: 2500, status: "vast", section_id: "salaris" },
      { date: "2026-01-10", amount: -120, status: "vast", section_id: "boodschappen" },
      { date: "2026-02-03", amount: -80, status: "vast", section_id: "boodschappen" },
      { date: "2026-02-04", amount: -75, status: "onvoorzien", section_id: null },
      { date: "2026-02-06", amount: -30, status: "nieuw", section_id: null },
      { date: "2026-02-07", amount: -999, status: "genegeerd", section_id: null },
      { date: "2025-12-31", amount: -500, status: "vast", section_id: "boodschappen" },
    ],
    ...overrides,
  };
}

describe("computeReview", () => {
  it("telt alleen de gekozen periode en negeert genegeerde regels", () => {
    const review = computeReview(input());
    expect(review.income).toBe(2500);
    expect(review.spent).toBe(120 + 80 + 75 + 30);
    expect(review.months).toHaveLength(12);
    expect(review.months[1]).toMatchObject({ month: "2026-02", spent: 185 });
  });

  it("zet de uitgaven naast het plan, met het plan alleen voor maanden met gegevens", () => {
    const review = computeReview(input());
    expect(review.monthsWithData).toBe(2);
    const boodschappen = review.categories.find((c) => c.sectionId === "boodschappen")!;
    expect(boodschappen).toMatchObject({ planned: 800, actual: 200 });
    const salaris = review.categories.find((c) => c.sectionId === "salaris")!;
    expect(salaris).toMatchObject({ planned: 5000, actual: 2500 });
  });

  it("scheidt onvoorzien en nog niet ingedeeld", () => {
    const review = computeReview(input({ manualUnexpected: [{ date: "2026-03-01", amount: 60 }, { date: "2025-03-01", amount: 99 }] }));
    expect(review.onvoorzienBank).toBe(75);
    expect(review.onvoorzienManual).toBe(60);
    expect(review.unsortedSpent).toBe(30);
    expect(review.unsortedCount).toBe(1);
  });

  it("werkt voor één maand", () => {
    const review = computeReview(input({ period: "2026-02" }));
    expect(review.months).toHaveLength(1);
    expect(review.monthsWithData).toBe(1);
    expect(review.spent).toBe(185);
    expect(review.categories.find((c) => c.sectionId === "boodschappen")).toMatchObject({ planned: 400, actual: 80 });
  });

  it("laat een terugbetaling de uitgave verlagen", () => {
    const review = computeReview(
      input({
        transactions: [
          { date: "2026-01-10", amount: -100, status: "vast", section_id: "boodschappen" },
          { date: "2026-01-12", amount: 25, status: "vast", section_id: "boodschappen" },
        ],
      }),
    );
    expect(review.categories.find((c) => c.sectionId === "boodschappen")!.actual).toBe(75);
  });

  it("geeft nullen zonder gegevens", () => {
    const review = computeReview(input({ transactions: [] }));
    expect(review.monthsWithData).toBe(0);
    expect(review.income).toBe(0);
    expect(review.categories).toEqual([]);
  });
});

describe("planProgress", () => {
  it("geeft het aandeel van het plan en hoever de maand is", async () => {
    const { planProgress } = await import("./review");
    const result = planProgress(600, 1200, 15, 30);
    expect(result.percent).toBe(50);
    expect(result.elapsedPercent).toBe(50);
    expect(result.remaining).toBe(600);
    expect(result.ahead).toBe(false);
  });

  it("meldt dat je voorloopt als je sneller uitgeeft dan de maand vordert", async () => {
    const { planProgress } = await import("./review");
    expect(planProgress(900, 1200, 10, 30).ahead).toBe(true);
  });

  it("meldt boven het plan met een negatief restbedrag", async () => {
    const { planProgress } = await import("./review");
    const result = planProgress(1300, 1200, 30, 30);
    expect(result.ahead).toBe(true);
    expect(result.remaining).toBe(-100);
  });

  it("deelt niet door nul zonder plan", async () => {
    const { planProgress } = await import("./review");
    expect(planProgress(50, 0, 5, 30).percent).toBe(0);
  });
});
