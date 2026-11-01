import { describe, expect, it } from "vitest";
import { newIngredients, parseIngredients, weekDates, weekMonday } from "./meals";

describe("parseIngredients", () => {
  it("splitst op komma's, puntkomma's en regels", () => {
    expect(parseIngredients("pasta, tomaten; ui\nknoflook")).toEqual(["pasta", "tomaten", "ui", "knoflook"]);
  });

  it("haalt spaties en dubbele weg, hoofdletters maken niet uit", () => {
    expect(parseIngredients("  Ui ,ui,  rode   ui ,, ")).toEqual(["Ui", "rode ui"]);
  });

  it("geeft niets voor leeg", () => {
    expect(parseIngredients("")).toEqual([]);
    expect(parseIngredients(null)).toEqual([]);
  });

  it("begrenst het aantal en de lengte", () => {
    const many = Array.from({ length: 80 }, (_, i) => `item${i}`).join(",");
    expect(parseIngredients(many)).toHaveLength(40);
    expect(parseIngredients("x".repeat(200))[0]).toHaveLength(80);
  });
});

describe("newIngredients", () => {
  it("laat weg wat al op de lijst staat", () => {
    expect(newIngredients(["Melk", "eieren", "brood"], ["melk ", "Brood"])).toEqual(["eieren"]);
    expect(newIngredients(["a"], [])).toEqual(["a"]);
  });
});

describe("weekMonday en weekDates", () => {
  it("vindt de maandag", () => {
    expect(weekMonday("2026-11-01")).toBe("2026-10-26"); // zondag
    expect(weekMonday("2026-11-02")).toBe("2026-11-02"); // maandag
    expect(weekMonday("2026-11-04")).toBe("2026-11-02");
  });

  it("geeft zeven opeenvolgende dagen", () => {
    expect(weekDates("2026-10-26")).toEqual(["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"]);
  });
});
