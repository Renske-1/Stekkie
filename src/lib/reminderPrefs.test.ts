import { describe, expect, it } from "vitest";
import { REMINDER_GROUPS, filterMuted, groupOf, sanitizeMuted } from "./reminderPrefs";

const r = (id: string) => ({ id, message: id });

describe("groupOf", () => {
  it("herkent de soort aan het begin van het id", () => {
    expect(groupOf("agenda-12-2026-11-03")).toBe("agenda");
    expect(groupOf("contract-abc-2026-12-01-21")).toBe("contracten");
    expect(groupOf("budget-over-s1-2026-10")).toBe("budget");
    expect(groupOf("maandoverzicht-2026-10")).toBe("afschrift");
    expect(groupOf("afschrift-2026-11")).toBe("afschrift");
    expect(groupOf("moment-zorgverzekering-2026")).toBe("jaarlijks");
    expect(groupOf("iets-nieuws-1")).toBeNull();
  });

  it("geeft elke soort een eigen, onderscheidbare sleutel", () => {
    expect(new Set(REMINDER_GROUPS.map((g) => g.key)).size).toBe(REMINDER_GROUPS.length);
  });
});

describe("filterMuted", () => {
  const all = [r("agenda-1"), r("contract-1"), r("moment-x-2026"), r("onbekend-1")];

  it("laat alles door als er niets uit staat", () => {
    expect(filterMuted(all, [])).toHaveLength(4);
    expect(filterMuted(all, null)).toHaveLength(4);
  });

  it("laat weg wat uit staat, en houdt onbekende meldingen", () => {
    expect(filterMuted(all, ["agenda", "jaarlijks"]).map((x) => x.id)).toEqual(["contract-1", "onbekend-1"]);
  });
});

describe("sanitizeMuted", () => {
  it("houdt alleen bekende soorten, zonder dubbele", () => {
    expect(sanitizeMuted(["agenda", "agenda", "rommel", 5, "budget"])).toEqual(["agenda", "budget"]);
    expect(sanitizeMuted("agenda")).toEqual([]);
    expect(sanitizeMuted(null)).toEqual([]);
  });
});
