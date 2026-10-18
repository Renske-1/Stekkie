import { describe, expect, it } from "vitest";
import { detectRecurring, normalizeCounterparty, type RecurringTx } from "./recurring";

let n = 0;
const tx = (date: string, amount: number, counterparty: string, over: Partial<RecurringTx> = {}): RecurringTx => ({
  id: `t${++n}`,
  date,
  amount,
  counterparty,
  description: null,
  status: "nieuw",
  section_id: null,
  item_id: null,
  ...over,
});

describe("normalizeCounterparty", () => {
  it("haalt cijfers en leestekens weg en neemt de eerste drie woorden", () => {
    expect(normalizeCounterparty("NETFLIX.COM 1234")).toBe("netflix com");
    expect(normalizeCounterparty("Albert Heijn Nuland 5512 NLD")).toBe("albert heijn nuland");
    expect(normalizeCounterparty(null)).toBe("");
  });
});

describe("detectRecurring", () => {
  const netflix = [tx("2026-07-12", -13.99, "Netflix"), tx("2026-08-12", -13.99, "Netflix"), tx("2026-09-13", -13.99, "Netflix"), tx("2026-10-12", -13.99, "Netflix")];

  it("vindt een betaling die elke maand terugkomt", () => {
    const [s] = detectRecurring(netflix);
    expect(s).toMatchObject({ name: "Netflix", amount: 13.99, payDay: 12, months: 4, direction: "uitgave" });
    expect(s.txIds).toHaveLength(4);
  });

  it("vindt ook inkomsten, zoals salaris", () => {
    const salary = ["2026-08-25", "2026-09-25", "2026-10-25"].map((d) => tx(d, 3200, "Werkgever BV"));
    expect(detectRecurring(salary)[0]).toMatchObject({ direction: "inkomst", amount: 3200, payDay: 25 });
  });

  it("heeft minstens drie verschillende maanden nodig", () => {
    expect(detectRecurring(netflix.slice(0, 2))).toEqual([]);
    expect(detectRecurring([tx("2026-10-01", -10, "Kapper"), tx("2026-10-08", -10, "Kapper"), tx("2026-10-15", -10, "Kapper")])).toEqual([]);
  });

  it("negeert winkels waar het bedrag steeds anders is", () => {
    const shop = [tx("2026-08-03", -42.1, "Albert Heijn"), tx("2026-09-04", -88.5, "Albert Heijn"), tx("2026-10-05", -17.3, "Albert Heijn")];
    expect(detectRecurring(shop)).toEqual([]);
  });

  it("slaat regels over die al bij een post horen of genegeerd zijn", () => {
    const linked = netflix.map((t) => ({ ...t, item_id: "post" }));
    const ignored = netflix.map((t) => ({ ...t, status: "genegeerd" }));
    expect(detectRecurring(linked)).toEqual([]);
    expect(detectRecurring(ignored)).toEqual([]);
  });

  it("stelt niet voor wat al een post in Vast budget is", () => {
    expect(detectRecurring(netflix, ["Netflix abonnement"])).toEqual([]);
    expect(detectRecurring(netflix, ["Huur"])).toHaveLength(1);
  });

  it("onthoudt de hoofdpost als alle regels daar al in zijn ingedeeld", () => {
    const sorted = netflix.map((t) => ({ ...t, status: "vast", section_id: "abonnementen" }));
    expect(detectRecurring(sorted)[0].sectionId).toBe("abonnementen");
    const mixed = [...sorted.slice(0, 3), { ...sorted[3], section_id: "overig" }];
    expect(detectRecurring(mixed)[0].sectionId).toBeNull();
  });

  it("rekent een afwijkende betaling niet mee als de rest overeenkomt", () => {
    const withOutlier = [...netflix, tx("2026-06-20", -99, "Netflix")];
    const [s] = detectRecurring(withOutlier);
    expect(s.txIds).toHaveLength(4);
  });
});
