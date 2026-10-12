import { describe, expect, it } from "vitest";
import { matchRule, rulePattern, type BankRule } from "./bankRules";

describe("rulePattern", () => {
  it("normaliseert de tegenpartij", () => {
    expect(rulePattern("  Albert   Heijn 1234 ")).toBe("albert heijn 1234");
  });

  it("valt terug op de omschrijving zonder tegenpartij", () => {
    expect(rulePattern("", "Spotify AB")).toBe("spotify ab");
  });
});

describe("matchRule", () => {
  const rules: BankRule[] = [
    { pattern: "albert heijn", status: "vast", section_id: "boodschappen" },
    { pattern: "albert heijn to go", status: "onvoorzien", section_id: null },
  ];

  it("vindt een regel op naam of omschrijving", () => {
    expect(matchRule({ counterparty: "Albert Heijn 1234", description: "" }, rules)?.section_id).toBe("boodschappen");
    expect(matchRule({ counterparty: "", description: "Betaling ALBERT HEIJN" }, rules)?.status).toBe("vast");
  });

  it("kiest de meest specifieke regel", () => {
    expect(matchRule({ counterparty: "Albert Heijn To Go Utrecht", description: "" }, rules)?.status).toBe("onvoorzien");
  });

  it("geeft niets terug zonder treffer", () => {
    expect(matchRule({ counterparty: "Jumbo", description: "" }, rules)).toBeNull();
  });
});
