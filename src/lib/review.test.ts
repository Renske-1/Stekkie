import { describe, expect, it } from "vitest";
import { budgetVerdict, computeReview, summarizeBudget, type ReviewInput } from "./review";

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

describe("overige uitgaven bij een hoofdpost", () => {
  it("telt een overige uitgave mee bij de hoofdpost met dezelfde naam", () => {
    const review = computeReview(
      input({
        period: "2026-02",
        manualUnexpected: [
          { date: "2026-02-10", amount: 45, category: "boodschappen" },
          { date: "2026-02-11", amount: 20, category: "Auto" },
        ],
      }),
    );
    const boodschappen = review.categories.find((c) => c.sectionId === "boodschappen")!;
    expect(boodschappen).toMatchObject({ actual: 125, manual: 45 });
    expect(review.onvoorzienManual).toBe(20);
    expect(review.spent).toBe(185 + 45 + 20);
  });

  it("telt een maand met alleen overige uitgaven mee voor het plan", () => {
    const review = computeReview(
      input({ period: "2026-04", transactions: [], manualUnexpected: [{ date: "2026-04-02", amount: 30, category: "Boodschappen" }] }),
    );
    expect(review.monthsWithData).toBe(1);
    expect(review.categories.find((c) => c.sectionId === "boodschappen")).toMatchObject({ planned: 400, actual: 30 });
  });
});

describe("budgetVerdict", () => {
  it("oordeelt ruim, goed of te krap", () => {
    expect(budgetVerdict(400, 300)).toBe("ruim");
    expect(budgetVerdict(400, 340)).toBe("goed");
    expect(budgetVerdict(400, 420)).toBe("goed");
    expect(budgetVerdict(400, 460)).toBe("krap");
  });

  it("herkent uitgaven zonder plan en posten zonder beweging", () => {
    expect(budgetVerdict(0, 50)).toBe("niet-begroot");
    expect(budgetVerdict(0, 0)).toBeNull();
  });
});

describe("summarizeBudget", () => {
  const categories = [
    { sectionId: "a", label: "Boodschappen", type: "uitgaven" as const, planned: 800, actual: 960, manual: 0, items: [], unassigned: 0 },
    { sectionId: "b", label: "Vervoer", type: "uitgaven" as const, planned: 400, actual: 200, manual: 0, items: [], unassigned: 0 },
    { sectionId: "c", label: "Wonen", type: "uitgaven" as const, planned: 1000, actual: 1000, manual: 0, items: [], unassigned: 0 },
    { sectionId: "d", label: "Salaris", type: "inkomsten" as const, planned: 5000, actual: 5000, manual: 0, items: [], unassigned: 0 },
  ];

  it("telt de oordelen en geeft per maand gemiddelde adviezen, grootste eerst", () => {
    const summary = summarizeBudget(categories, 2);
    expect(summary.counts).toEqual({ goed: 1, ruim: 1, krap: 1, "niet-begroot": 0 });
    expect(summary.planned).toBe(2200);
    expect(summary.actual).toBe(2160);
    expect(summary.advice.map((a) => [a.label, a.perMonth])).toEqual([
      ["Vervoer", 100],
      ["Boodschappen", 80],
    ]);
  });

  it("slaat kleine afwijkingen over", () => {
    const summary = summarizeBudget([{ sectionId: "a", label: "Boodschappen", type: "uitgaven", planned: 100, actual: 120, manual: 0, items: [], unassigned: 0 }], 3);
    expect(summary.counts.krap).toBe(1);
    expect(summary.advice).toEqual([]);
  });
});

describe("uitgaven per post", () => {
  const items = [
    { id: "i-vast", section_id: "boodschappen", name: "Supermarkt" },
    { id: "i-markt", section_id: "boodschappen", name: "Markt" },
    { id: "i-salaris", section_id: "salaris", name: "Salaris Jan" },
  ];

  it("zet uitgaven naast het plan per post, uit afschriften en overige uitgaven", () => {
    const review = computeReview(
      input({
        period: "2026-02",
        items,
        plannedMonthlyByItem: { "i-vast": 300, "i-markt": 100 },
        transactions: [
          { date: "2026-02-03", amount: -80, status: "vast", section_id: "boodschappen", item_id: "i-vast" },
          { date: "2026-02-05", amount: -20, status: "vast", section_id: "boodschappen", item_id: null },
        ],
        manualUnexpected: [{ date: "2026-02-10", amount: 45, category: "Boodschappen", item_id: "i-markt" }],
      }),
    );
    const boodschappen = review.categories.find((c) => c.sectionId === "boodschappen")!;
    expect(boodschappen.actual).toBe(145);
    expect(boodschappen.items).toEqual([
      { itemId: "i-vast", name: "Supermarkt", planned: 300, actual: 80 },
      { itemId: "i-markt", name: "Markt", planned: 100, actual: 45 },
    ]);
    expect(boodschappen.unassigned).toBe(20);
  });

  it("negeert een post die bij een andere hoofdpost hoort", () => {
    const review = computeReview(
      input({
        period: "2026-02",
        items,
        plannedMonthlyByItem: {},
        transactions: [{ date: "2026-02-03", amount: -80, status: "vast", section_id: "boodschappen", item_id: "i-salaris" }],
      }),
    );
    const boodschappen = review.categories.find((c) => c.sectionId === "boodschappen")!;
    expect(boodschappen.items).toEqual([]);
    expect(boodschappen.unassigned).toBe(80);
  });

  it("laat een post zonder plan en zonder uitgaven weg", () => {
    const review = computeReview(input({ period: "2026-02", items, plannedMonthlyByItem: { "i-vast": 300 } }));
    const boodschappen = review.categories.find((c) => c.sectionId === "boodschappen")!;
    expect(boodschappen.items.map((i) => i.name)).toEqual(["Supermarkt"]);
  });
});

describe("posten die alleen in bepaalde maanden tellen", () => {
  const seasonalItems = [{ id: "kb", section_id: "salaris", amount: 250, months: [1, 4, 7, 10] }];

  it("telt het plan alleen mee in maanden met gegevens waarin de post valt", () => {
    const review = computeReview(input({ period: "2026", seasonalItems }));
    // januari en februari hebben gegevens; alleen januari valt in de gekozen maanden.
    expect(review.categories.find((c) => c.sectionId === "salaris")).toMatchObject({ planned: 5000 + 250 });
  });

  it("telt in een maand zonder de post niets extra", () => {
    const review = computeReview(input({ period: "2026-02", seasonalItems }));
    expect(review.categories.find((c) => c.sectionId === "salaris")!.planned).toBe(2500);
  });

  it("geeft de post ook per post door", () => {
    const review = computeReview(
      input({ period: "2026-01", items: [{ id: "kb", section_id: "salaris", name: "Kinderbijslag" }], seasonalItems, plannedMonthlyByItem: {} }),
    );
    expect(review.categories.find((c) => c.sectionId === "salaris")!.items).toEqual([{ itemId: "kb", name: "Kinderbijslag", planned: 250, actual: 0 }]);
  });
});

describe("een maand die op de 20e begint", () => {
  const sections = [{ id: "s1", label: "Boodschappen", type: "uitgaven" as const }];
  const tx = (date: string, amount: number) => ({ date, amount, status: "vast" as const, section_id: "s1" });

  it("deelt uitgaven in naar de periode waarin ze vallen", () => {
    const transactions = [tx("2026-10-19", -10), tx("2026-10-20", -20), tx("2026-11-19", -30), tx("2026-11-20", -40)];
    const oct = computeReview({ period: "2026-10", startDay: 20, transactions, sections, plannedMonthlyBySection: {}, manualUnexpected: [] });
    const nov = computeReview({ period: "2026-11", startDay: 20, transactions, sections, plannedMonthlyBySection: {}, manualUnexpected: [] });
    expect(oct.spent).toBe(50);
    expect(nov.spent).toBe(40);
  });

  it("geeft zonder startdag gewoon kalendermaanden", () => {
    const transactions = [tx("2026-10-19", -10), tx("2026-10-20", -20), tx("2026-11-19", -30)];
    const oct = computeReview({ period: "2026-10", transactions, sections, plannedMonthlyBySection: {}, manualUnexpected: [] });
    expect(oct.spent).toBe(30);
  });

  it("telt een jaar naar de perioden die erin beginnen", () => {
    const transactions = [tx("2026-01-10", -5), tx("2026-01-25", -7), tx("2026-12-25", -9), tx("2027-01-10", -11)];
    const year = computeReview({ period: "2026", startDay: 20, transactions, sections, plannedMonthlyBySection: {}, manualUnexpected: [] });
    expect(year.spent).toBe(7 + 9 + 11);
  });
});
