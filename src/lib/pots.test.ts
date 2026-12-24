import { describe, expect, it } from "vitest";
import { computePots, monthsToSave, potMonths } from "./pots";

const sections = [
  { id: "a", label: "Persoonlijk", type: "uitgaven" as const, role: "normaal" as const },
  { id: "s", label: "Sparen", type: "uitgaven" as const, role: "sparen" as const },
];
const item = (id: string, amount: number, category: string | null, extra = {}) => ({ id, section_id: "a", name: id, amount, frequency: "maand", is_estimate: false, category, ...extra });
const items = [item("vakantie", 200, "reservering"), item("verf", 1200, "onderhoud", { frequency: "jaar" }), item("buffer", 75, "buffer"), item("huur", 900, null), item("gok", 50, "reservering", { is_estimate: true })];
const pot = (category: string, start_amount = 100) => ({ category, start_date: "2026-10-15", started_at: "2026-10-15T12:00:00Z", start_amount });
const base = { sections, items, pots: [pot("reservering"), pot("buffer", 0)], entries: [], bank: [], costs: [], current: "2026-12", startDay: 1 };
const at = "2026-11-02T10:00:00Z";
const get = (input: Parameters<typeof computePots>[0], category: string) => computePots(input).find((p) => p.category === category)!;

describe("potjes", () => {
  it("laat de startmaand weg en telt elke maand daarna", () => {
    expect(potMonths("2026-10-15", "2026-12", 1)).toEqual(["2026-11", "2026-12"]);
    expect(potMonths("2026-10-15", "2026-12", 20)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(potMonths("2026-12-03", "2026-12", 1)).toEqual([]);
  });

  it("groeit met het budget, zonder schattingen", () => {
    expect(get(base, "reservering").state?.balance).toBe(500);
    expect(get(base, "onderhoud")).toMatchObject({ perMonth: 100, state: null });
  });

  it("haalt uitgaven eraf bij de categorie van de post", () => {
    const result = get({ ...base, bank: [{ date: "2026-11-02", amount: -150, status: "vast", item_id: "vakantie", created_at: at }, { date: "2026-11-02", amount: -900, status: "vast", item_id: "huur", created_at: at }], costs: [{ date: "2026-11-02", amount: 20, category: "Persoonlijk", item_id: "vakantie", created_at: at }] }, "reservering");
    expect(result.state).toMatchObject({ balance: 330, spent: 170, deposited: 400 });
  });

  it("rekent onvoorzien geboekte uitgaven bij Onvoorzien, maar geen boodschappen of subposten", () => {
    const cost = { date: "2026-11-02", created_at: at, amount: 10 };
    const result = get({ ...base, bank: [{ date: "2026-11-02", amount: -30, status: "onvoorzien", created_at: at }], costs: [{ ...cost, category: "Garage", kind: "overig" }, { ...cost, category: "Boodschappen", kind: "boekje" }, { ...cost, category: "persoonlijk", kind: "overig" }] }, "buffer");
    expect(result.state?.spent).toBe(40);
  });

  it("telt niets van voor de start, en op de startdag alleen wat later is ingevoerd", () => {
    const cost = (date: string, created_at: string) => ({ date, created_at, amount: 10, category: "x", item_id: "vakantie" });
    const result = get({ ...base, costs: [cost("2026-10-14", at), cost("2026-10-15", "2026-10-15T09:00:00Z"), cost("2026-10-15", "2026-10-15T15:00:00+02:00")] }, "reservering");
    expect(result.state?.spent).toBe(10);
  });

  it("gebruikt vastgelegde maanden en eigen bedragen", () => {
    const entry = { id: "e", category: "reservering", note: null, created_at: at };
    const result = get({ ...base, entries: [{ ...entry, month: "2026-11", date: "2026-11-01", amount: 150 }, { ...entry, month: null, date: "2026-11-03", amount: -25 }] }, "reservering");
    expect(result.state?.balance).toBe(100 + 150 + 200 - 25);
  });

  it("legt alleen afgelopen maanden vast die nog ontbreken", () => {
    expect(monthsToSave(base).map((m) => [m.category, m.month, m.amount])).toEqual([["reservering", "2026-11", 200], ["buffer", "2026-11", 75]]);
    expect(monthsToSave({ ...base, pots: [pot("buffer")], entries: [{ category: "buffer", month: "2026-11" }] })).toEqual([]);
  });
});
