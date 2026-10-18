import { HAIR_DEFAULTS, type BuildPeriod, type HairInput, type Heating, type HomeType, type Household, type Tenure, type UsageStyle } from "./benchmarks";

/** Wat je bij "Wat is normaal?" over je huishouden invult. Het wordt bewaard zodat je het één keer invult. */
export type RekenhulpProfile = {
  household: Household;
  homeType: HomeType;
  buildPeriod: BuildPeriod;
  heating: Heating;
  usage: UsageStyle;
  tenure: Tenure;
  /** Aantal kinderen met een sport, club of muziekles. */
  kidsWithClub: number;
  hair: HairInput;
};

export const DEFAULT_PROFILE: RekenhulpProfile = {
  household: { adults: 2, teens: 0, kids9to13: 0, kids4to8: 0, kids1to3: 0 },
  homeType: "tussenwoning",
  buildPeriod: "1992-2005",
  heating: "gas",
  usage: "gemiddeld",
  tenure: "koop",
  kidsWithClub: 0,
  hair: { ...HAIR_DEFAULTS, short: { ...HAIR_DEFAULTS.short, people: 1 }, long: { ...HAIR_DEFAULTS.long, people: 1 } },
};

const HOME_TYPES: HomeType[] = ["appartement", "tussenwoning", "hoekwoning", "twee-onder-een-kap", "vrijstaand"];
const BUILD_PERIODS: BuildPeriod[] = ["voor-1975", "1975-1991", "1992-2005", "2006-nu"];
const HEATINGS: Heating[] = ["gas", "warmtepomp"];
const USAGES: UsageStyle[] = ["zuinig", "gemiddeld", "ruim"];
const TENURES: Tenure[] = ["koop", "huur"];

function pick<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function whole(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

function amount(value: unknown, fallback: number) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.min(1000, Math.max(0, Math.round(n * 100) / 100)) : fallback;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function hairPart(value: unknown, fallback: HairInput["short"]) {
  const v = isObject(value) ? value : {};
  return { people: whole(v.people, 0, 10, fallback.people), price: amount(v.price, fallback.price), weeks: whole(v.weeks, 1, 52, fallback.weeks) };
}

/** Maakt van wat er is opgeslagen (of van het scherm komt) een geldig profiel: onbekende of rare waarden vallen terug op de standaard. */
export function sanitizeProfile(raw: unknown): RekenhulpProfile {
  const r = isObject(raw) ? raw : {};
  const h = isObject(r.household) ? r.household : {};
  const d = DEFAULT_PROFILE;
  const hair = isObject(r.hair) ? r.hair : {};
  return {
    household: {
      adults: whole(h.adults, 1, 10, d.household.adults),
      teens: whole(h.teens, 0, 10, 0),
      kids9to13: whole(h.kids9to13, 0, 10, 0),
      kids4to8: whole(h.kids4to8, 0, 10, 0),
      kids1to3: whole(h.kids1to3, 0, 10, 0),
    },
    homeType: pick(r.homeType, HOME_TYPES, d.homeType),
    buildPeriod: pick(r.buildPeriod, BUILD_PERIODS, d.buildPeriod),
    heating: pick(r.heating, HEATINGS, d.heating),
    usage: pick(r.usage, USAGES, d.usage),
    tenure: pick(r.tenure, TENURES, d.tenure),
    kidsWithClub: whole(r.kidsWithClub, 0, 10, 0),
    hair: {
      short: hairPart(hair.short, d.hair.short),
      long: hairPart(hair.long, d.hair.long),
      color: hairPart(hair.color, d.hair.color),
    },
  };
}
