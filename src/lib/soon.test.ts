import { describe, expect, it } from "vitest";
import { relativeDay } from "./soon";

describe("relativeDay", () => {
  it("noemt vandaag, morgen en overmorgen", () => {
    expect(relativeDay("2026-10-18", "2026-10-18")).toBe("Vandaag");
    expect(relativeDay("2026-10-19", "2026-10-18")).toBe("Morgen");
    expect(relativeDay("2026-10-20", "2026-10-18")).toBe("Overmorgen");
  });

  it("noemt daarna de dag en datum", () => {
    expect(relativeDay("2026-10-25", "2026-10-18")).toMatch(/25/);
    expect(relativeDay("2026-10-25", "2026-10-18")).toMatch(/okt/);
  });
});
