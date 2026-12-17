import { describe, expect, it } from "vitest";
import { allergiesIn, findRecipe, ingredientName, planWeek, splitList, type Recipe } from "./recipes";

const page = (json: unknown) => `<html><head><script type="application/ld+json">${JSON.stringify(json)}</script></head></html>`;

describe("findRecipe", () => {
  it("leest een recept, ook in een @graph", () => {
    const html = page({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Pagina" },
        {
          "@type": ["Recipe"],
          name: "Pasta pesto",
          recipeYield: "4 personen",
          recipeIngredient: ["300 g penne", "1 potje pesto", "<b>50 g</b> pijnboompitten"],
          recipeCategory: "Hoofdgerecht",
          keywords: "vega, snel",
        },
      ],
    });
    expect(findRecipe(html)).toEqual({
      name: "Pasta pesto",
      servings: 4,
      ingredients: ["300 g penne", "1 potje pesto", "50 g pijnboompitten"],
      labels: ["hoofdgerecht", "vega", "snel"],
    });
  });

  it("geeft null zonder recept of zonder ingrediënten", () => {
    expect(findRecipe("<html></html>")).toBeNull();
    expect(findRecipe(page({ "@type": "Recipe", name: "Leeg" }))).toBeNull();
    expect(findRecipe('<script type="application/ld+json">{kapot</script>')).toBeNull();
  });
});

describe("ingredientName", () => {
  it("haalt hoeveelheid, eenheid en toelichting weg", () => {
    expect(ingredientName("500 g rundergehakt (mager)")).toBe("rundergehakt");
    expect(ingredientName("2 el olijfolie")).toBe("olijfolie");
    expect(ingredientName("1 blik tomatenblokjes")).toBe("tomatenblokjes");
    expect(ingredientName("3 teentjes knoflook, fijngesneden")).toBe("knoflook");
    expect(ingredientName("½ bosje peterselie")).toBe("peterselie");
    expect(ingredientName("zout")).toBe("zout");
  });
});

describe("allergiesIn", () => {
  it("herkent bekende allergieën en eigen woorden", () => {
    const ingredients = ["300 g penne", "50 g pijnboompitten", "2 el pindakaas", "verse koriander"];
    expect(allergiesIn(ingredients, ["pinda", "gluten", "vis", "koriander"])).toEqual(["pinda", "gluten", "koriander"]);
  });

  it("ziet een woord in een ander woord niet als allergie", () => {
    expect(allergiesIn(["2 uien"], ["ei"])).toEqual([]);
    expect(allergiesIn(["2 eieren"], ["ei"])).toEqual(["ei"]);
  });
});

describe("splitList", () => {
  it("maakt een nette lijst", () => {
    expect(splitList("Vega, snel,, vega\nkind")).toEqual(["vega", "snel", "kind"]);
  });
});

describe("planWeek", () => {
  const r = (id: string, labels: string[], ingredients: string[] = ["ui"]): Recipe => ({ id, name: id, url: null, servings: 2, ingredients, labels });
  const list = [
    { recipe: r("pasta", ["vega"], ["penne"]), cost: 4 },
    { recipe: r("sate", ["vlees"], ["pindasaus", "pinda"]), cost: 6 },
    { recipe: r("curry", ["vega"]), cost: 9 },
    { recipe: r("stamppot", ["vlees"]), cost: 3 },
  ];
  const fixed = () => 0.5;

  it("laat recepten met een allergie weg en kiest eerst wat bij je wensen past", () => {
    const week = planWeek(list, 2, { allergies: ["pinda"], wishes: ["vega"], budgetLeft: null, random: fixed });
    expect(week.map((x) => x.id).sort()).toEqual(["curry", "pasta"]);
  });

  it("blijft binnen het budget", () => {
    const week = planWeek(list, 2, { allergies: ["pinda"], wishes: [], budgetLeft: 8, random: fixed });
    expect(week.map((x) => x.id).sort()).toEqual(["pasta", "stamppot"]);
  });

  it("kiest nooit twee keer hetzelfde, ook als er te weinig recepten zijn", () => {
    expect(planWeek(list, 7, { allergies: [], wishes: [], budgetLeft: null, random: fixed })).toHaveLength(4);
  });
});

import { isPublicIp } from "./recipeFetch";

describe("isPublicIp", () => {
  it("weigert eigen netwerk, localhost en cloud-binnenkant", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "172.20.0.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "::ffff:127.0.0.1"]) {
      expect(isPublicIp(ip)).toBe(false);
    }
    expect(isPublicIp("93.184.216.34")).toBe(true);
    expect(isPublicIp("niet-een-ip")).toBe(false);
  });
});

import { shoppingNames } from "./recipes";

describe("shoppingNames", () => {
  it("laat zout, peper en olie weg en dubbelt niet", () => {
    expect(shoppingNames(["500 g gehakt", "zout", "peper", "2 el olijfolie", "1 ui", "1 ui"])).toEqual(["gehakt", "ui"]);
  });
});

import { formatAmount, neededAmount, peopleFactor, recipeItems, scaleIngredient } from "./recipes";

describe("scaleIngredient", () => {
  it("rekent hoeveelheden om", () => {
    expect(scaleIngredient("500 g gehakt", 0.5)).toBe("250 g gehakt");
    expect(scaleIngredient("2 uien", 1.5)).toBe("3 uien");
    expect(scaleIngredient("1 ui", 0.5)).toBe("½ ui");
    expect(scaleIngredient("1,5 el olie", 2)).toBe("3 el olie");
    expect(scaleIngredient("½ bloemkool", 2)).toBe("1 bloemkool");
    expect(scaleIngredient("1/2 citroen", 3)).toBe("1½ citroen");
    expect(scaleIngredient("200g rijst", 1.5)).toBe("300g rijst");
    expect(scaleIngredient("2-3 teentjes knoflook", 2)).toBe("4-6 teentjes knoflook");
    expect(scaleIngredient("400 ml kokosmelk", 0.75)).toBe("300 ml kokosmelk");
  });
  it("laat regels zonder getal en factor 1 met rust", () => {
    expect(scaleIngredient("snufje zout", 2)).toBe("snufje zout");
    expect(scaleIngredient("peper", 3)).toBe("peper");
    expect(scaleIngredient("500 g gehakt", 1)).toBe("500 g gehakt");
  });
  it("rondt netjes af", () => {
    expect(formatAmount(333.3)).toBe("335");
    expect(formatAmount(12.4)).toBe("12");
    expect(formatAmount(0.1)).toBe("¼");
    expect(formatAmount(2.7)).toBe("2¾");
  });
});

describe("recipeItems", () => {
  const products = [
    { name: "AH Rundergehakt", link: "a", price: 3.5, size: "300 g" },
    { name: "AH Rundergehakt", link: "b", price: 5.29, size: "500 g" },
    { name: "AH Rundergehakt", link: "c", price: 9.99, size: "1 kg" },
    { name: "AH Uien", link: "d", price: 1.29, size: "1 kg" },
    { name: "AH Ui", link: "e", price: 0.25, size: "per stuk" },
    { name: "AH Tomatenblokjes", link: "f", price: 0.79, size: "400 g" },
  ];
  it("weet hoeveel je nodig hebt", () => {
    expect(neededAmount("250 g gehakt")).toEqual({ amount: { value: 250, unit: "g" }, packs: null });
    expect(neededAmount("1,5 kg aardappels")).toEqual({ amount: { value: 1500, unit: "g" }, packs: null });
    expect(neededAmount("2 uien")).toEqual({ amount: { value: 2, unit: "st" }, packs: null });
    expect(neededAmount("2 blikken tomaten")).toEqual({ amount: null, packs: 2 });
    expect(neededAmount("2 el olie")).toEqual({ amount: null, packs: null });
    expect(neededAmount("peper")).toEqual({ amount: null, packs: null });
  });
  it("neemt de kleinste verpakking die genoeg is", () => {
    const [gehakt] = recipeItems(["250 g rundergehakt"], 1, products);
    expect(gehakt).toMatchObject({ link: "a", qty: 1, price: 3.5 });
    const [meer] = recipeItems(["500 g rundergehakt"], 1, products);
    expect(meer).toMatchObject({ link: "b", qty: 1 });
  });
  it("koopt vaker als je voor meer personen kookt", () => {
    const [gehakt] = recipeItems(["300 g rundergehakt"], peopleFactor(2, 4), products);
    expect(gehakt).toMatchObject({ link: "a", qty: 2 });
    const items = recipeItems(["2 blikken tomatenblokjes"], 2, products);
    expect(items[0]).toMatchObject({ link: "f", qty: 4 });
  });
  it("laat zout, peper en olie weg", () => {
    expect(recipeItems(["zout", "2 el olijfolie", "1 ui"], 1, products).map((i) => i.name)).toEqual(["ui"]);
  });
});
