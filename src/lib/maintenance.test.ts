import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextMaintenanceDue } from "./maintenance";

describe("nextMaintenanceDue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is vandaag aan de beurt als het nog nooit gedaan is", () => {
    vi.setSystemTime(new Date("2026-10-12T10:00:00Z"));
    expect(nextMaintenanceDue(null, 6)).toBe("2026-10-12");
  });

  it("telt de frequentie in maanden op bij de laatste keer", () => {
    expect(nextMaintenanceDue("2026-01-15", 6)).toBe("2026-07-15");
    expect(nextMaintenanceDue("2026-10-31", 12)).toBe("2027-10-31");
    expect(nextMaintenanceDue("2026-11-20", 3)).toBe("2027-02-20");
  });
});
