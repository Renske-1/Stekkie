import { describe, expect, it } from "vitest";
import { freeToSpend } from "./freeToSpend";

const sections = [
  { id: "ink", label: "Inkomen", type: "inkomsten" as const, role: "normaal" as const },
  { id: "won", label: "Wonen", type: "uitgaven" as const, role: "wonen" as const },
  { id: "per", label: "Persoonlijk", type: "uitgaven" as const, role: "normaal" as const },
  { id: "spa", label: "Sparen", type: "uitgaven" as const, role: "sparen" as const },
];
const item = (id: string, section_id: string, amount: number, extra = {}) => ({ id, section_id, amount, frequency: "maand", months: null, is_estimate: false, category: null, ...extra });
const items = [
  item("salaris", "ink", 3000),
  item("huur", "won", 1000),
  item("eten", "per", 400),
  item("vakantie", "per", 200, { category: "reservering" }),
  item("onverwacht", "per", 100, { category: "buffer" }),
  item("rekening", "spa", 300),
];
const run = (over: Partial<Parameters<typeof freeToSpend>[0]> = {}) => freeToSpend({ sections, items, month: 5, bank: [], costs: [], trackedPots: [], ...over });
const out = (amount: number, item_id: string | null, section_id: string | null, status = "vast") => ({ amount: -amount, status, section_id, item_id });

describe("freeToSpend", () => {
  it("is inkomen min vaste lasten, potjes en sparen", () => {
    expect(run()).toEqual({ free: 1000, income: 3000, expenses: 1700, savings: 300, extra: 0 });
  });

  it("verandert niet als een geplande last wordt afgeschreven", () => {
    expect(run({ bank: [out(1000, "huur", "won"), out(390, "eten", "per")] })!.free).toBe(1000);
  });

  it("haalt alleen eraf wat er boven het plan is uitgegeven", () => {
    expect(run({ bank: [out(450, "eten", "per")] })).toMatchObject({ free: 950, extra: 50 });
    expect(run({ bank: [out(430, "eten", "per")], costs: [{ amount: 20, category: "Persoonlijk", item_id: "eten", kind: "boekje" }] })!.free).toBe(950);
  });

  it("laat een uitgave zonder post eerst binnen de subpost vallen", () => {
    expect(run({ costs: [{ amount: 60, category: "persoonlijk ", kind: "boekje" }] })!.free).toBe(1000);
    expect(run({ costs: [{ amount: 700, category: "Persoonlijk", kind: "boekje" }] })!.free).toBe(1000);
    expect(run({ costs: [{ amount: 760, category: "Persoonlijk", kind: "boekje" }] })!.free).toBe(940);
  });

  it("trekt een uitgave buiten het budget helemaal af", () => {
    expect(run({ costs: [{ amount: 80, category: "Iets anders", kind: "boekje" }] })).toMatchObject({ free: 920, extra: 80 });
  });

  it("betaalt onvoorziene uitgaven eerst uit de post voor onvoorzien", () => {
    expect(run({ bank: [out(90, null, null, "onvoorzien")] })!.free).toBe(1000);
    expect(run({ bank: [out(90, null, null, "onvoorzien")], costs: [{ amount: 60, category: "Garage", kind: "overig" }] })!.free).toBe(950);
  });

  it("telt uitgaven uit een bijgehouden potje niet mee", () => {
    const bank = [out(900, "vakantie", "per"), out(500, null, null, "onvoorzien")];
    expect(run({ bank })!.free).toBe(-100);
    expect(run({ bank, trackedPots: ["reservering", "buffer"] })!.free).toBe(1000);
  });

  it("telt extra inkomen mee, maar rekent niet met een salaris dat nog moet komen als tekort", () => {
    expect(run({ bank: [{ amount: 3200, status: "vast", section_id: "ink", item_id: "salaris" }] })!.free).toBe(1200);
    expect(run({ bank: [{ amount: 100, status: "vast", section_id: "ink", item_id: null }] })!.free).toBe(1000);
  });

  it("slaat niet ingedeelde en genegeerde regels over, en schattingen", () => {
    expect(run({ bank: [out(500, null, null, "nieuw"), out(500, "eten", "per", "genegeerd")] })!.free).toBe(1000);
    expect(run({ items: [...items, item("gok", "per", 999, { is_estimate: true })] })!.free).toBe(1000);
  });

  it("geeft een tekort als negatief bedrag en niets zonder inkomen", () => {
    expect(run({ items: [...items, item("auto", "per", 1200)] })!.free).toBe(-200);
    expect(run({ items: items.filter((i) => i.id !== "salaris") })).toBeNull();
  });
});
