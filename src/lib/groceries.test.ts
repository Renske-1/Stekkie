import { describe, expect, it } from "vitest";
import { bestMatch, mealCost, normalize, parseStore, priceItems, sanitizeItems, searchProducts, type GroceryProduct } from "./groceries";

const products: GroceryProduct[] = [
  { name: "AH Rundergehakt", link: "a1", price: 4.99, size: "500 g" },
  { name: "AH Half-om-half gehakt", link: "a2", price: 3.89, size: "500 g" },
  { name: "AH Gehaktballen", link: "a3", price: 3.49, size: "400 g" },
  { name: "AH Spaghetti", link: "a4", price: 1.09, size: "500 g" },
  { name: "Crème fraîche", link: "a5", price: 1.29, size: "125 ml" },
  { name: "Gekookte eieren", link: "a6", price: 2.0, size: "6 stuks" },
];

describe("normalize", () => {
  it("haalt accenten en leestekens weg", () => {
    expect(normalize("Crème fraîche!")).toBe("creme fraiche");
  });
});

describe("parseStore", () => {
  it("leest de producten van één winkel en slaat rommel over", () => {
    const raw = [{ n: "ah", d: [{ n: "Melk", l: "m1", p: 1.19, s: "1 l" }, { n: "Kapot", l: "x", p: "duur" }, null] }, { n: "jumbo", d: [] }];
    expect(parseStore(raw, "ah")).toEqual([{ name: "Melk", link: "m1", price: 1.19, size: "1 l" }]);
    expect(parseStore(raw, "lidl")).toEqual([]);
    expect(parseStore("onzin", "ah")).toEqual([]);
  });
});

describe("searchProducts", () => {
  it("vindt producten op het begin van een woord, losse woorden eerst", () => {
    const names = searchProducts(products, "gehakt").map((p) => p.name);
    // "Rundergehakt" begint niet met "gehakt" en valt erbuiten; het losse woord "gehakt" komt vóór "Gehaktballen".
    expect(names).toEqual(["AH Half-om-half gehakt", "AH Gehaktballen"]);
  });

  it("negeert accenten en hoofdletters", () => {
    expect(searchProducts(products, "creme FRAICHE")[0].link).toBe("a5");
  });

  it("geeft niets bij een leeg zoekwoord", () => {
    expect(searchProducts(products, "  ")).toEqual([]);
  });
});

describe("bestMatch", () => {
  it("kiest het product dat precies het ingrediënt is, geen samengesteld product", () => {
    expect(bestMatch(products, "gehakt")?.link).toBe("a2");
    expect(bestMatch(products, "ei")?.link).toBe("a6");
    expect(bestMatch(products, "kaviaar")).toBeUndefined();
  });
});

describe("sanitizeItems en mealCost", () => {
  it("houdt alleen geldige ingrediënten en rekent het totaal uit", () => {
    const items = sanitizeItems([
      { name: "spaghetti", qty: 2, product: "AH Spaghetti", link: "a4", price: 1.09, size: "500 g" },
      { name: "ui", qty: 0 },
      { name: "", qty: 1 },
      "rommel",
    ]);
    expect(items).toEqual([
      { name: "spaghetti", qty: 2, product: "AH Spaghetti", link: "a4", price: 1.09, size: "500 g" },
      { name: "ui", qty: 1 },
    ]);
    expect(mealCost(items)).toBe(2.18);
  });
});

describe("priceItems", () => {
  it("geeft de prijs van nu en zoekt zelf een product als het gekozen product hier niet bestaat", () => {
    const items = [
      { name: "spaghetti", qty: 1, link: "a4", product: "AH Spaghetti", price: 0.99, size: "500 g" },
      { name: "gehakt", qty: 2, link: "van-een-andere-winkel", product: "Oud", price: 9, size: "" },
      { name: "kaviaar", qty: 1 },
    ];
    const priced = priceItems(items, products);
    expect(priced[0].price).toBe(1.09);
    expect(priced[1].link).toBe("a2");
    expect(priced[2].price).toBeUndefined();
    expect(mealCost(priced)).toBe(8.87);
  });

  it("laat alles staan als er geen prijzen zijn", () => {
    const items = [{ name: "ui", qty: 1, link: "x", product: "Ui", price: 0.5, size: "" }];
    expect(priceItems(items, [])).toEqual(items);
  });
});

import { parseSize } from "./groceries";

describe("parseSize", () => {
  it("leest de inhoud van een verpakking", () => {
    expect(parseSize("500 g")).toEqual({ value: 500, unit: "g" });
    expect(parseSize("1,5 l")).toEqual({ value: 1500, unit: "ml" });
    expect(parseSize("4 x 125 g")).toEqual({ value: 500, unit: "g" });
    expect(parseSize("ca. 110 g")).toEqual({ value: 110, unit: "g" });
    expect(parseSize("6 stuks")).toEqual({ value: 6, unit: "st" });
    expect(parseSize("per stuk")).toEqual({ value: 1, unit: "st" });
    expect(parseSize("Jumbo Rundergehakt 1 Kg")).toEqual({ value: 1000, unit: "g" });
    expect(parseSize("per pakket")).toBeNull();
  });
});
