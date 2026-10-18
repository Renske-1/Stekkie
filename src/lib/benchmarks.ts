/**
 * Richtbedragen voor "wat is normaal?": een losse rekenhulp, nergens anders in de app gebruikt.
 *
 * Elke categorie krijgt een bandbreedte (laag / gemiddeld / hoog) per maand voor een huishouden. Waar er
 * een officiële bron is (Nibud, Keuze) is dat zo benoemd; de rest zijn schattingen met uitgangspunten die
 * je zelf kunt aanpassen. De bedragen zijn indicaties, geen norm of advies.
 */

export type Range = { low: number; typical: number; high: number };

export type Household = {
  adults: number; // vanaf 18 jaar
  teens: number; // 14 t/m 17 jaar: eten als volwassene
  kids9to13: number;
  kids4to8: number;
  kids1to3: number;
};

export const personsIn = (h: Household) => h.adults + h.teens + h.kids9to13 + h.kids4to8 + h.kids1to3;

const round = (n: number) => Math.round(n);
const scale = (range: Range, factor: number): Range => ({
  low: range.low * factor,
  typical: range.typical * factor,
  high: range.high * factor,
});

// ---------------------------------------------------------------------------------------------
// Boodschappen — Nibud, "Huishoudelijke uitgaven" (minimale kosten voor gezonde voeding, juli 2026)
// ---------------------------------------------------------------------------------------------

const DAYS_PER_MONTH = 365.25 / 12;

/** Minimale voedingskosten per persoon per dag (Nibud, naar Voedingscentrum). Volwassene = gemiddelde van man en vrouw 14–50. */
const FOOD_PER_DAY = { adult: (8.57 + 7.72) / 2, kid9to13: 7.11, kid4to8: 4.37, kid1to3: 3.08 };

/**
 * Grotere huishoudens betalen per persoon minder, kleinere meer. De factoren sluiten aan op de Nibud-voorbeelden
 * (alleenstaande € 272,52, stel € 495,48, stel met twee kinderen € 743,38 per maand).
 */
const FOOD_HOUSEHOLD_FACTOR: Record<number, number> = { 1: 1.1, 2: 1, 3: 0.94, 4: 0.8795, 5: 0.85 };

const FOOD_LEVELS = { typical: 1.3, high: 1.6 };

export function foodEstimate(h: Household): Range {
  const persons = personsIn(h);
  if (persons === 0) return { low: 0, typical: 0, high: 0 };
  const perDay =
    (h.adults + h.teens) * FOOD_PER_DAY.adult +
    h.kids9to13 * FOOD_PER_DAY.kid9to13 +
    h.kids4to8 * FOOD_PER_DAY.kid4to8 +
    h.kids1to3 * FOOD_PER_DAY.kid1to3;
  const factor = FOOD_HOUSEHOLD_FACTOR[Math.min(persons, 5)];
  const minimum = perDay * DAYS_PER_MONTH * factor;
  return { low: minimum, typical: minimum * FOOD_LEVELS.typical, high: minimum * FOOD_LEVELS.high };
}

// ---------------------------------------------------------------------------------------------
// Energie en water — Nibud, "Kosten energie en water" (tarieven juni 2026; verbruik Milieu Centraal/CBS)
// ---------------------------------------------------------------------------------------------

export type HomeType = "appartement" | "tussenwoning" | "hoekwoning" | "twee-onder-een-kap" | "vrijstaand";
export type BuildPeriod = "voor-1975" | "1975-1991" | "1992-2005" | "2006-nu";
export type Heating = "gas" | "warmtepomp";
export type UsageStyle = "zuinig" | "gemiddeld" | "ruim";

const GAS_M3_PER_YEAR: Record<HomeType, number> = {
  appartement: 770,
  tussenwoning: 1030,
  hoekwoning: 1200,
  "twee-onder-een-kap": 1360,
  vrijstaand: 1790,
};

/**
 * Invloed van het bouwjaar op het gasverbruik, t.o.v. het gemiddelde van het woningtype. Afgeleid van de
 * ANWB/CBS-cijfers (tussenwoning 1992–2006: 820 m³ tegenover gemiddeld 1.030 m³; oude rijwoning 1.220 m³
 * tegenover nieuwe 970 m³). De waarden voor de andere perioden zijn schattingen in diezelfde richting.
 */
const BUILD_FACTOR: Record<BuildPeriod, number> = {
  "voor-1975": 1.25,
  "1975-1991": 1.1,
  "1992-2005": 0.8,
  "2006-nu": 0.65,
};

const USAGE_FACTOR: Record<UsageStyle, number> = { zuinig: 0.85, gemiddeld: 1, ruim: 1.25 };

const ELECTRICITY_KWH_PER_YEAR: Record<number, number> = { 1: 1600, 2: 2410, 3: 2950, 4: 3510, 5: 3880 };

const WATER_PER_MONTH: Record<number, number> = { 1: 17.7, 2: 21.85, 3: 26.1, 4: 32.25, 5: 35.95 };

const TARIFF = {
  gasPerM3: 1.31,
  gasFixedPerMonth: 30.05,
  electricityPerKwh: 0.25,
  electricityFixedPerMonth: 48.85,
  electricityTaxCreditPerYear: 628.96,
};

/** Een warmtepomp vervangt het gas voor verwarming met ongeveer 2,8 kWh stroom per m³ gas (rendement ~3,5). */
const HEAT_PUMP_KWH_PER_M3 = 2.8;

export type EnergyInput = {
  persons: number;
  homeType: HomeType;
  buildPeriod: BuildPeriod;
  heating: Heating;
  usage: UsageStyle;
};

function energyAt(input: EnergyInput, usageFactor: number) {
  const persons = Math.max(1, input.persons);
  const gasM3 = GAS_M3_PER_YEAR[input.homeType] * BUILD_FACTOR[input.buildPeriod] * usageFactor;
  const baseKwh =
    persons <= 5
      ? ELECTRICITY_KWH_PER_YEAR[persons]
      : ELECTRICITY_KWH_PER_YEAR[5] + (persons - 5) * 370;
  const extraKwh = input.heating === "warmtepomp" ? gasM3 * HEAT_PUMP_KWH_PER_M3 : 0;
  const kwh = baseKwh * usageFactor + extraKwh;

  const gas = input.heating === "gas" ? (gasM3 * TARIFF.gasPerM3) / 12 + TARIFF.gasFixedPerMonth : 0;
  const electricity = Math.max(
    0,
    (kwh * TARIFF.electricityPerKwh) / 12 + TARIFF.electricityFixedPerMonth - TARIFF.electricityTaxCreditPerYear / 12,
  );
  return { gas, electricity };
}

/** Gas en stroom per maand (laag = zuinig, gemiddeld = gekozen gebruik, hoog = royaal). */
export function energyEstimate(input: EnergyInput): { gas: Range; electricity: Range; total: Range } {
  const typicalUsage = USAGE_FACTOR[input.usage];
  const lowUsage = typicalUsage * 0.85;
  const highUsage = typicalUsage * 1.25;
  const low = energyAt(input, lowUsage);
  const typical = energyAt(input, typicalUsage);
  const high = energyAt(input, highUsage);
  return {
    gas: { low: low.gas, typical: typical.gas, high: high.gas },
    electricity: { low: low.electricity, typical: typical.electricity, high: high.electricity },
    total: {
      low: low.gas + low.electricity,
      typical: typical.gas + typical.electricity,
      high: high.gas + high.electricity,
    },
  };
}

export function waterEstimate(persons: number): Range {
  const n = Math.max(1, persons);
  const typical = n <= 5 ? WATER_PER_MONTH[n] : WATER_PER_MONTH[5] + (n - 5) * 3.7;
  return { low: typical * 0.85, typical, high: typical * 1.25 };
}

// ---------------------------------------------------------------------------------------------
// Zorgverzekering — Keuze, 2026: gemiddelde basispremie € 159,30 p.m. (€ 142,40 – € 185), eigen risico € 385
// ---------------------------------------------------------------------------------------------

const HEALTH = { low: 142.4, typical: 159.3, high: 185, ownRiskPerYear: 385 };

/** Alleen volwassenen (18+) betalen premie en eigen risico; het eigen risico is hier per maand omgerekend. */
export function healthInsuranceEstimate(adults: number): Range {
  const reserve = HEALTH.ownRiskPerYear / 12;
  return {
    low: adults * (HEALTH.low + reserve),
    typical: adults * (HEALTH.typical + reserve),
    high: adults * (HEALTH.high + reserve),
  };
}

// ---------------------------------------------------------------------------------------------
// Schattingen zonder officiële bron: drogist, kleding, kapper
// ---------------------------------------------------------------------------------------------

const CARE_PER_PERSON: Record<"adult" | "child", Range> = {
  adult: { low: 15, typical: 25, high: 40 },
  child: { low: 5, typical: 10, high: 15 },
};

/** Drogisterij: shampoo, tandpasta, deodorant, verzorging. Schatting. */
export function personalCareEstimate(h: Household): Range {
  const adults = h.adults + h.teens;
  const kids = h.kids9to13 + h.kids4to8 + h.kids1to3;
  const total = (key: keyof Range) => adults * CARE_PER_PERSON.adult[key] + kids * CARE_PER_PERSON.child[key];
  return { low: total("low"), typical: total("typical"), high: total("high") };
}

const CLOTHING_PER_PERSON = {
  adult: { low: 45, typical: 70, high: 100 },
  teen: { low: 50, typical: 75, high: 100 },
  kid: { low: 25, typical: 40, high: 60 },
} satisfies Record<string, Range>;

/** Kleding en schoenen per maand, gemiddeld over het jaar. Schatting, in lijn met de Nibud-richtbedragen voor een gezin. */
export function clothingEstimate(h: Household): Range {
  const kids = h.kids9to13 + h.kids4to8 + h.kids1to3;
  const total = (key: keyof Range) =>
    h.adults * CLOTHING_PER_PERSON.adult[key] + h.teens * CLOTHING_PER_PERSON.teen[key] + kids * CLOTHING_PER_PERSON.kid[key];
  return { low: total("low"), typical: total("typical"), high: total("high") };
}

export type HairInput = {
  /** Kort haar (heren, jongens): aantal personen, prijs per knipbeurt, weken tussen twee bezoeken. */
  short: { people: number; price: number; weeks: number };
  /** Halflang of lang haar (dames, meisjes). */
  long: { people: number; price: number; weeks: number };
  /** Kleuren of highlights: aantal personen, prijs per keer, weken tussen twee keer. */
  color: { people: number; price: number; weeks: number };
};

export const HAIR_DEFAULTS: HairInput = {
  short: { people: 0, price: 28, weeks: 6 },
  long: { people: 0, price: 50, weeks: 8 },
  color: { people: 0, price: 85, weeks: 10 },
};

const perMonth = (part: { people: number; price: number; weeks: number }) =>
  part.weeks > 0 ? (part.people * part.price * (52 / part.weeks)) / 12 : 0;

/** Kapper per maand uit wat je zelf invult (aantal, prijs, frequentie); de band geeft ruimte voor andere salons. */
export function hairEstimate(input: HairInput): Range {
  const typical = perMonth(input.short) + perMonth(input.long) + perMonth(input.color);
  return { low: typical * 0.8, typical, high: typical * 1.25 };
}

// ---------------------------------------------------------------------------------------------
// Vaste lasten van het huishouden: gemeentelijke lasten, internet en telefoon, verzekeringen
// ---------------------------------------------------------------------------------------------

export type Tenure = "koop" | "huur";

/**
 * Gemeentelijke woonlasten (OZB, afvalstoffenheffing, rioolheffing) — COELO, Atlas van de lokale lasten 2026:
 * landelijk gemiddelde per jaar voor een eenpersoons- en een meerpersoonshuishouden, in een huur- of koopwoning.
 * De spreiding tussen gemeenten is groot, vandaar de brede band. Waterschapsbelasting zit er niet in.
 */
const MUNICIPAL_PER_YEAR: Record<Tenure, { single: number; multi: number }> = {
  huur: { single: 391, multi: 500 },
  koop: { single: 1000, multi: 1095 },
};

export function municipalEstimate(tenure: Tenure, persons: number): Range {
  if (persons <= 0) return { low: 0, typical: 0, high: 0 };
  const perYear = MUNICIPAL_PER_YEAR[tenure][persons === 1 ? "single" : "multi"];
  const typical = perYear / 12;
  return { low: typical * 0.7, typical, high: typical * 1.4 };
}

/** Internet en tv samen: Keuze noemt gemiddeld € 60 tot € 80 per maand zonder korting. */
export function internetTvEstimate(persons: number): Range {
  return persons > 0 ? { low: 40, typical: 65, high: 90 } : { low: 0, typical: 0, high: 0 };
}

/** Mobiel abonnement per volwassene of tiener; Pricewise: gemiddeld € 23 voor twee simkaarten (2024). Schatting voor de rest. */
export function mobileEstimate(h: Household): Range {
  const phones = h.adults + h.teens;
  return { low: phones * 5, typical: phones * 12, high: phones * 25 };
}

/** Streamingdiensten (film, series, muziek): schatting, want veel huishoudens hebben er geen of juist meerdere. */
export function streamingEstimate(persons: number): Range {
  return persons > 0 ? { low: 0, typical: 18, high: 40 } : { low: 0, typical: 0, high: 0 };
}

/**
 * Overige verzekeringen (inboedel, aansprakelijkheid, bij koop ook opstal). Schatting op basis van vergelijkers:
 * inboedel met aansprakelijkheid kost vaak € 7 tot € 15 per maand, met opstal erbij ongeveer € 15 tot € 30.
 * Zorg-, auto-, reis- en levensverzekeringen zitten hier niet in.
 */
export function insuranceEstimate(tenure: Tenure, persons: number): Range {
  if (persons <= 0) return { low: 0, typical: 0, high: 0 };
  return tenure === "koop" ? { low: 15, typical: 25, high: 40 } : { low: 7, typical: 12, high: 20 };
}

// ---------------------------------------------------------------------------------------------
// Kinderen: school en sport (schattingen; opvang hangt te veel van de situatie af om te middelen)
// ---------------------------------------------------------------------------------------------

/**
 * Ouderbijdrage en schoolreisjes per kind: op de basisschool gemiddeld zo'n € 50 per jaar, op de middelbare school
 * zo'n € 200 per jaar (met uitschieters tot € 600), omgerekend per maand. Schatting.
 */
export function schoolEstimate(h: Household): Range {
  const primary = h.kids4to8 + h.kids9to13;
  return {
    low: primary * 0 + h.teens * 8,
    typical: primary * 4 + h.teens * 17,
    high: primary * 10 + h.teens * 50,
  };
}

/** Sport, club of muziekles per kind dat er iets aan doet: schatting. */
export function sportEstimate(kidsWithClub: number): Range {
  const n = Math.max(0, kidsWithClub);
  return { low: n * 8, typical: n * 20, high: n * 35 };
}

// ---------------------------------------------------------------------------------------------
// Totaal en beoordeling
// ---------------------------------------------------------------------------------------------

export function sumRanges(ranges: Range[]): Range {
  return ranges.reduce(
    (sum, r) => ({ low: sum.low + r.low, typical: sum.typical + r.typical, high: sum.high + r.high }),
    { low: 0, typical: 0, high: 0 },
  );
}

export type Verdict = "krap" | "realistisch" | "ruim";

/** Is jouw bedrag krap (onder het lage richtbedrag), ruim (boven het hoge) of realistisch (ertussen)? */
export function judge(mine: number, range: Range): Verdict {
  if (mine < round(range.low)) return "krap";
  if (mine > round(range.high)) return "ruim";
  return "realistisch";
}

export const roundEuro = round;
export { scale as scaleRange };
