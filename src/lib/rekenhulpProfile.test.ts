import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, sanitizeProfile } from "./rekenhulpProfile";

describe("sanitizeProfile", () => {
  it("geeft de standaard bij niets of rommel", () => {
    expect(sanitizeProfile(null)).toEqual(DEFAULT_PROFILE);
    expect(sanitizeProfile("tekst")).toEqual(DEFAULT_PROFILE);
    expect(sanitizeProfile([])).toEqual(DEFAULT_PROFILE);
  });

  it("neemt geldige waarden over", () => {
    const profile = sanitizeProfile({
      household: { adults: 2, teens: 1, kids9to13: 0, kids4to8: 2, kids1to3: 1 },
      homeType: "vrijstaand",
      tenure: "huur",
      heating: "warmtepomp",
      kidsWithClub: 2,
    });
    expect(profile.household).toEqual({ adults: 2, teens: 1, kids9to13: 0, kids4to8: 2, kids1to3: 1 });
    expect(profile.homeType).toBe("vrijstaand");
    expect(profile.tenure).toBe("huur");
    expect(profile.heating).toBe("warmtepomp");
    expect(profile.kidsWithClub).toBe(2);
  });

  it("begrenst aantallen en weigert onbekende keuzes", () => {
    const profile = sanitizeProfile({ household: { adults: 0, teens: 99, kids1to3: -4 }, homeType: "kasteel", usage: 5, hair: { short: { people: 50, price: -3, weeks: 0 } } });
    expect(profile.household.adults).toBe(1);
    expect(profile.household.teens).toBe(10);
    expect(profile.household.kids1to3).toBe(0);
    expect(profile.homeType).toBe(DEFAULT_PROFILE.homeType);
    expect(profile.usage).toBe(DEFAULT_PROFILE.usage);
    expect(profile.hair.short).toEqual({ people: 10, price: 0, weeks: 1 });
  });
});
