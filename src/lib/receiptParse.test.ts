import { describe, expect, it } from "vitest";
import { findAmount, findDate, findMerchant, guessCategory, parseReceipt } from "./receiptParse";

const TODAY = "2026-10-13";

const GARAGE = `GARAGE VAN DIJK
Industrieweg 12  1234 AB Utrecht
Tel 030-1234567
Datum: 08-10-2026  14:32
Accu 12V 60Ah            129,00
Montage                   35,00
Subtotaal                164,00
BTW 21%                   28,46
TOTAAL                   164,00
Pinnen                   164,00
Bedankt voor uw bezoek`;

describe("findAmount", () => {
  it("neemt het totaal en niet een los artikel of de btw", () => {
    expect(findAmount(GARAGE)).toEqual({ amount: 164, confident: true });
  });

  it("geeft 'te betalen' voorrang boven 'totaal' (bijvoorbeeld na korting)", () => {
    const text = "Totaal 25,00\nKorting -2,00\nTe betalen 23,00\nContant 50,00\nWisselgeld 27,00";
    expect(findAmount(text)).toEqual({ amount: 23, confident: true });
  });

  it("leest een bedrag op de regel na het woord Totaal", () => {
    expect(findAmount("TOTAAL\nEUR 18,95")).toEqual({ amount: 18.95, confident: true });
  });

  it("begrijpt duizendtallen en een punt als decimaalteken", () => {
    expect(findAmount("Totaal 1.234,56").amount).toBe(1234.56);
    expect(findAmount("Total 12.50").amount).toBe(12.5);
  });

  it("valt terug op het grootste bedrag, met lagere zekerheid", () => {
    expect(findAmount("Boek 12,50\nPen 3,25")).toEqual({ amount: 12.5, confident: false });
  });

  it("geeft null als er geen bedrag staat", () => {
    expect(findAmount("Welkom bij de winkel").amount).toBeNull();
  });
});

describe("findDate", () => {
  it("leest dd-mm-jjjj, dd/mm/jj en jjjj-mm-dd", () => {
    expect(findDate("Datum: 08-10-2026", TODAY)).toBe("2026-10-08");
    expect(findDate("8/10/26 14:32", TODAY)).toBe("2026-10-08");
    expect(findDate("2026-10-01", TODAY)).toBe("2026-10-01");
  });

  it("leest een datum met maandnaam", () => {
    expect(findDate("12 okt 2026", TODAY)).toBe("2026-10-12");
    expect(findDate("3 MRT 2026", TODAY)).toBe("2026-03-03");
  });

  it("negeert onmogelijke, toekomstige of heel oude data", () => {
    expect(findDate("31-02-2026", TODAY)).toBeNull();
    expect(findDate("01-01-2030", TODAY)).toBeNull();
    expect(findDate("01-01-2010", TODAY)).toBeNull();
  });

  it("slaat een ongeldige datum over en pakt de eerstvolgende geldige", () => {
    expect(findDate("kassa 99-99-9999 en 05-10-2026", TODAY)).toBe("2026-10-05");
  });
});

describe("findMerchant", () => {
  it("pakt de eerste echte regel en schrijft die netjes", () => {
    expect(findMerchant(GARAGE)).toBe("Garage Van Dijk");
  });

  it("slaat regels als 'kassabon' of een website over", () => {
    expect(findMerchant("KASSABON\nwww.winkel.nl\nGAMMA BOUWMARKT\n12,00")).toBe("Gamma Bouwmarkt");
  });

  it("geeft null als er niets bruikbaars staat", () => {
    expect(findMerchant("12,00\n---")).toBeNull();
  });
});

describe("guessCategory", () => {
  it("herkent een paar bekende soorten winkels", () => {
    expect(guessCategory("SHELL Utrecht")).toBe("Auto");
    expect(guessCategory("Kruidvat")).toBe("Gezondheid");
    expect(guessCategory("Gamma")).toBe("Huis & tuin");
    expect(guessCategory("Onbekende winkel")).toBeNull();
  });
});

describe("parseReceipt", () => {
  it("combineert alles voor een garage-bon", () => {
    expect(parseReceipt(GARAGE, TODAY)).toEqual({
      amount: 164,
      amountConfident: true,
      date: "2026-10-08",
      merchant: "Garage Van Dijk",
      category: "Auto",
    });
  });
});
