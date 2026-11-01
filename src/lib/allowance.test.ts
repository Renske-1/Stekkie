import { describe, expect, it } from "vitest";
import { dailyAllowance } from "./allowance";

describe("dailyAllowance", () => {
  it("verdeelt wat er over is over de resterende dagen, vandaag meegeteld", () => {
    // 20 oktober t/m 19 november is 31 dagen; op 2 november zijn er nog 18 over.
    const a = dailyAllowance(360, "2026-11-02", "2026-10", 20)!;
    expect(a.daysLeft).toBe(18);
    expect(a.perDay).toBeCloseTo(20, 5);
  });

  it("telt op de laatste dag nog één dag", () => {
    expect(dailyAllowance(50, "2026-11-19", "2026-10", 20)).toEqual({ perDay: 50, daysLeft: 1 });
  });

  it("werkt ook met een gewone kalendermaand", () => {
    expect(dailyAllowance(310, "2026-10-01", "2026-10", 1)).toEqual({ perDay: 10, daysLeft: 31 });
  });

  it("geeft niets als er niets meer over is", () => {
    expect(dailyAllowance(0, "2026-11-02", "2026-10", 20)).toBeNull();
    expect(dailyAllowance(-40, "2026-11-02", "2026-10", 20)).toBeNull();
  });

  it("geeft niets als de periode al voorbij is", () => {
    expect(dailyAllowance(100, "2026-11-25", "2026-10", 20)).toBeNull();
  });
});
