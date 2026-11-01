import { describe, expect, it } from "vitest";
import { YEARLY_MOMENTS, yearlyMomentReminders } from "./yearlyMoments";

const ids = (date: string) => yearlyMomentReminders(date).map((r) => r.id);

describe("yearlyMomentReminders", () => {
  it("toont de zorgverzekering in november en december", () => {
    expect(ids("2026-11-01")).toContain("moment-zorgverzekering-2026");
    expect(ids("2026-12-31")).toContain("moment-zorgverzekering-2026");
    expect(ids("2026-10-31")).not.toContain("moment-zorgverzekering-2026");
  });

  it("toont toeslagen pas vanaf half november", () => {
    expect(ids("2026-11-14")).not.toContain("moment-toeslagen-2026");
    expect(ids("2026-11-15")).toContain("moment-toeslagen-2026");
  });

  it("toont de aangifte tot en met 1 mei", () => {
    expect(ids("2027-04-02")).not.toContain("moment-aangifte-2027");
    expect(ids("2027-04-03")).toContain("moment-aangifte-2027");
    expect(ids("2027-05-01")).toContain("moment-aangifte-2027");
    expect(ids("2027-05-02")).not.toContain("moment-aangifte-2027");
  });

  it("geeft elk jaar een nieuw id", () => {
    expect(ids("2026-11-20")).toContain("moment-zorgverzekering-2026");
    expect(ids("2027-11-20")).toContain("moment-zorgverzekering-2027");
  });

  it("zwijgt buiten alle vensters", () => {
    expect(ids("2026-08-15")).toEqual([]);
    expect(ids("2026-09-10")).toEqual([]);
  });

  it("heeft unieke sleutels en vensters binnen één jaar", () => {
    expect(new Set(YEARLY_MOMENTS.map((m) => m.key)).size).toBe(YEARLY_MOMENTS.length);
    for (const m of YEARLY_MOMENTS) expect(m.from[0] * 100 + m.from[1]).toBeLessThanOrEqual(m.to[0] * 100 + m.to[1]);
  });
});
