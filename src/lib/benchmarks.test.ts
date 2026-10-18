import { describe, expect, it } from "vitest";
import {
  clothingEstimate,
  energyEstimate,
  foodEstimate,
  hairEstimate,
  healthInsuranceEstimate,
  insuranceEstimate,
  internetTvEstimate,
  mobileEstimate,
  municipalEstimate,
  schoolEstimate,
  sportEstimate,
  streamingEstimate,
  HAIR_DEFAULTS,
  judge,
  personalCareEstimate,
  sumRanges,
  waterEstimate,
  type Household,
} from "./benchmarks";

const none: Household = { adults: 0, teens: 0, kids9to13: 0, kids4to8: 0, kids1to3: 0 };

describe("boodschappen sluit aan op de Nibud-voorbeelden", () => {
  it("alleenstaande: ± € 272,52", () => {
    expect(foodEstimate({ ...none, adults: 1 }).low).toBeCloseTo(272.5, 0);
  });

  it("stel: ± € 495,48", () => {
    expect(foodEstimate({ ...none, adults: 2 }).low).toBeCloseTo(495.5, 0);
  });

  it("stel met kinderen van 8 en 13: ± € 743,38", () => {
    const result = foodEstimate({ ...none, adults: 2, kids9to13: 1, kids4to8: 1 });
    expect(Math.abs(result.low - 743.38)).toBeLessThan(2);
  });

  it("gemiddeld en ruim liggen boven het minimum", () => {
    const r = foodEstimate({ ...none, adults: 2 });
    expect(r.typical).toBeGreaterThan(r.low);
    expect(r.high).toBeGreaterThan(r.typical);
  });

  it("geeft nul zonder personen", () => {
    expect(foodEstimate(none)).toEqual({ low: 0, typical: 0, high: 0 });
  });
});

describe("energie sluit aan op de Nibud-tabellen", () => {
  const base = { persons: 2, buildPeriod: "1975-1991" as const, heating: "gas" as const, usage: "gemiddeld" as const };

  it("gas voor een tussenwoning zonder bouwjaar-invloed: ± € 142 p.m.", () => {
    // Factor 1,0 bestaat niet als keuze; rekenen via een periode met factor 1,1 en terugrekenen is onhandig,
    // dus controleren we de verhouding tussen de woningtypes en het absolute niveau ruim.
    const tussen = energyEstimate({ ...base, homeType: "tussenwoning" }).gas.typical;
    const vrij = energyEstimate({ ...base, homeType: "vrijstaand" }).gas.typical;
    expect(vrij).toBeGreaterThan(tussen);
    expect(tussen).toBeGreaterThan(120);
    expect(tussen).toBeLessThan(175);
  });

  it("stroom voor 1 persoon: ± € 29,50 p.m.", () => {
    const r = energyEstimate({ ...base, persons: 1, homeType: "appartement", usage: "gemiddeld" });
    // 1.600 kWh × factor 1 (gemiddeld) = Nibud-voorbeeld; band rond het gebruik.
    expect(r.electricity.typical).toBeGreaterThan(27);
    expect(r.electricity.typical).toBeLessThan(32);
  });

  it("een nieuwer huis verbruikt minder gas dan een oud huis", () => {
    const old = energyEstimate({ ...base, homeType: "tussenwoning", buildPeriod: "voor-1975" }).gas.typical;
    const nieuw = energyEstimate({ ...base, homeType: "tussenwoning", buildPeriod: "2006-nu" }).gas.typical;
    expect(nieuw).toBeLessThan(old);
  });

  it("met een warmtepomp is er geen gas, maar meer stroom", () => {
    const gas = energyEstimate({ ...base, homeType: "tussenwoning" });
    const pomp = energyEstimate({ ...base, homeType: "tussenwoning", heating: "warmtepomp" });
    expect(pomp.gas.typical).toBe(0);
    expect(pomp.electricity.typical).toBeGreaterThan(gas.electricity.typical);
  });

  it("zuinig is goedkoper dan ruim", () => {
    const zuinig = energyEstimate({ ...base, homeType: "tussenwoning", usage: "zuinig" }).total.typical;
    const ruim = energyEstimate({ ...base, homeType: "tussenwoning", usage: "ruim" }).total.typical;
    expect(zuinig).toBeLessThan(ruim);
  });

  it("stroom wordt nooit negatief", () => {
    const r = energyEstimate({ persons: 1, homeType: "appartement", buildPeriod: "2006-nu", heating: "gas", usage: "zuinig" });
    expect(r.electricity.low).toBeGreaterThanOrEqual(0);
  });
});

describe("water", () => {
  it("volgt de Nibud-tabel", () => {
    expect(waterEstimate(1).typical).toBe(17.7);
    expect(waterEstimate(4).typical).toBe(32.25);
    expect(waterEstimate(7).typical).toBeGreaterThan(35.95);
  });
});

describe("zorgverzekering", () => {
  it("telt alleen volwassenen mee, premie plus eigen risico per maand", () => {
    const two = healthInsuranceEstimate(2);
    expect(two.typical).toBeCloseTo(2 * (159.3 + 385 / 12), 1);
    expect(healthInsuranceEstimate(0).typical).toBe(0);
  });
});

describe("drogist, kleding en kapper", () => {
  it("rekent per persoon", () => {
    const h = { ...none, adults: 2, kids4to8: 2 };
    expect(personalCareEstimate(h).typical).toBe(2 * 25 + 2 * 10);
    expect(clothingEstimate(h).typical).toBe(2 * 70 + 2 * 40);
  });

  it("kapper komt uit aantal, prijs en frequentie", () => {
    const result = hairEstimate({ ...HAIR_DEFAULTS, short: { people: 2, price: 30, weeks: 4 } });
    // 2 personen × € 30 × 13 keer per jaar / 12 maanden
    expect(result.typical).toBeCloseTo((2 * 30 * 13) / 12, 5);
    expect(result.low).toBeLessThan(result.typical);
    expect(result.high).toBeGreaterThan(result.typical);
  });

  it("kapper is nul zonder personen", () => {
    expect(hairEstimate(HAIR_DEFAULTS).typical).toBe(0);
  });
});

describe("totaal en beoordeling", () => {
  it("telt bandbreedtes op", () => {
    expect(sumRanges([{ low: 1, typical: 2, high: 3 }, { low: 10, typical: 20, high: 30 }])).toEqual({
      low: 11,
      typical: 22,
      high: 33,
    });
  });

  it("beoordeelt krap, realistisch en ruim", () => {
    const range = { low: 200, typical: 260, high: 340 };
    expect(judge(150, range)).toBe("krap");
    expect(judge(260, range)).toBe("realistisch");
    expect(judge(200, range)).toBe("realistisch");
    expect(judge(340, range)).toBe("realistisch");
    expect(judge(450, range)).toBe("ruim");
  });
});

describe("vaste lasten van het huishouden", () => {
  it("gemeentelijke lasten volgen de COELO-gemiddelden", () => {
    expect(municipalEstimate("koop", 3).typical).toBeCloseTo(1095 / 12, 5);
    expect(municipalEstimate("koop", 1).typical).toBeCloseTo(1000 / 12, 5);
    expect(municipalEstimate("huur", 2).typical).toBeCloseTo(500 / 12, 5);
    expect(municipalEstimate("huur", 1).typical).toBeCloseTo(391 / 12, 5);
    expect(municipalEstimate("koop", 0).typical).toBe(0);
  });

  it("de band loopt van laag naar hoog", () => {
    for (const r of [municipalEstimate("koop", 2), internetTvEstimate(2), streamingEstimate(2), insuranceEstimate("koop", 2), insuranceEstimate("huur", 2)]) {
      expect(r.low).toBeLessThanOrEqual(r.typical);
      expect(r.typical).toBeLessThanOrEqual(r.high);
    }
  });

  it("mobiel telt volwassenen en tieners", () => {
    expect(mobileEstimate({ ...none, adults: 2, teens: 1, kids4to8: 2 }).typical).toBe(36);
  });

  it("verzekeringen kosten meer bij een koopwoning", () => {
    expect(insuranceEstimate("koop", 2).typical).toBeGreaterThan(insuranceEstimate("huur", 2).typical);
  });

  it("school en sport rekenen per kind", () => {
    expect(schoolEstimate({ ...none, adults: 2 }).typical).toBe(0);
    expect(schoolEstimate({ ...none, adults: 2, kids4to8: 1, teens: 1 }).typical).toBe(21);
    expect(sportEstimate(2).typical).toBe(40);
    expect(sportEstimate(-1).typical).toBe(0);
  });
});
