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

import { formatAmount, packsFor, scaleIngredient } from "./recipes";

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
  it("koopt vaker bij meer personen", () => {
    expect(packsFor(4, 2)).toBe(1);
    expect(packsFor(4, 4)).toBe(1);
    expect(packsFor(4, 5)).toBe(2);
    expect(packsFor(4, 6)).toBe(2);
    expect(packsFor(2, 6)).toBe(3);
    expect(packsFor(null, 6)).toBe(1);
  });
});
