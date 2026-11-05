import { describe, expect, it } from "vitest";
import { weekSummaryMessage } from "./weekSummary";

const none = { events: 0, payments: 0, paymentTotal: 0, meals: 0, tasks: 0 };

describe("weekSummaryMessage", () => {
  it("zwijgt als er niets is", () => {
    expect(weekSummaryMessage(none)).toBeNull();
  });

  it("noemt alleen wat er is", () => {
    expect(weekSummaryMessage({ ...none, events: 1 })).toBe("Je week: 1 afspraak");
    expect(weekSummaryMessage({ ...none, events: 3, tasks: 2 })).toBe("Je week: 3 afspraken en 2 taken");
  });

  it("zet alles in een lopende zin met het bedrag van de vaste lasten", () => {
    const text = weekSummaryMessage({ events: 2, payments: 1, paymentTotal: 1000, meals: 5, tasks: 1 })!;
    expect(text).toMatch(/^Je week: 2 afspraken, 1 vaste last \(.*1\.000.*\), 5 maaltijden gepland en 1 taak$/);
  });
});
