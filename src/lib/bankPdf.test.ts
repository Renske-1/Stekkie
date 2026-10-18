import { describe, expect, it } from "vitest";
import { parseAmount, parseLeadingDate, parseStatementLines, type PdfLine } from "./bankPdf";

/** Een regel uit paren van x-positie en tekst (de breedte schatten we op de lengte van de tekst). */
function line(y: number, ...cells: [number, string][]): PdfLine {
  return { page: 1, y, items: cells.map(([x, text]) => ({ x, width: text.length * 4.5, text })) };
}

describe("parseLeadingDate", () => {
  it("leest de gangbare datumvormen", () => {
    expect(parseLeadingDate("14-10-2026 Albert Heijn", null)).toEqual({ date: "2026-10-14", rest: "Albert Heijn" });
    expect(parseLeadingDate("14/10/26", null)?.date).toBe("2026-10-14");
    expect(parseLeadingDate("2026-10-14 Salaris", null)?.date).toBe("2026-10-14");
    expect(parseLeadingDate("14 okt 2026 Tikkie", null)?.date).toBe("2026-10-14");
    expect(parseLeadingDate("3 maart 2026", null)?.date).toBe("2026-03-03");
  });

  it("gebruikt het jaar van de kop als er geen jaar staat", () => {
    expect(parseLeadingDate("14 okt Albert Heijn", 2026)?.date).toBe("2026-10-14");
    expect(parseLeadingDate("14-10 Albert Heijn", 2026)?.date).toBe("2026-10-14");
    expect(parseLeadingDate("14 okt Albert Heijn", null)).toBeNull();
  });

  it("weigert onmogelijke data en gewone tekst", () => {
    expect(parseLeadingDate("31-02-2026", null)).toBeNull();
    expect(parseLeadingDate("Albert Heijn 14-10-2026", null)).toBeNull();
  });
});

describe("parseAmount", () => {
  it("leest Nederlandse bedragen met teken", () => {
    expect(parseAmount("1.234,56")).toEqual({ value: 1234.56, sign: 0 });
    expect(parseAmount("-23,45")).toEqual({ value: 23.45, sign: -1 });
    expect(parseAmount("23,45-")).toEqual({ value: 23.45, sign: -1 });
    expect(parseAmount("+3.250,00")).toEqual({ value: 3250, sign: 1 });
    expect(parseAmount("€ 12,00")).toEqual({ value: 12, sign: 0 });
  });

  it("weigert wat geen bedrag is", () => {
    expect(parseAmount("Albert Heijn")).toBeNull();
    expect(parseAmount("12")).toBeNull();
    expect(parseAmount("NL12INGB0001234567")).toBeNull();
    expect(parseAmount("14-10-2026")).toBeNull();
  });
});

describe("parseStatementLines", () => {
  it("leest een tabel met de kolommen Af en Bij", () => {
    const result = parseStatementLines([
      line(780, [40, "Afschrift oktober 2026"]),
      line(740, [40, "Datum"], [120, "Naam / Omschrijving"], [300, "Rekening"], [420, "Af"], [480, "Bij"]),
      line(720, [40, "14-10-2026"], [120, "Albert Heijn Nuland"], [300, "NL12INGB0001234567"], [415, "23,45"]),
      line(710, [120, "Pasvolgnr 12 14-10-2026 12:44"]),
      line(690, [40, "13-10-2026"], [120, "Werkgever BV"], [300, "NL90RABO0123456789"], [470, "3.250,00"]),
      line(670, [40, "12-10-2026"], [120, "Kruidvat"], [415, "8,99"]),
    ]);
    expect(result.rows).toEqual([
      { date: "2026-10-14", amount: -23.45, counterparty: "Albert Heijn Nuland NL12INGB0001234567", description: "Pasvolgnr 12 14-10-2026 12:44" },
      { date: "2026-10-13", amount: 3250, counterparty: "Werkgever BV NL90RABO0123456789", description: "Werkgever BV NL90RABO0123456789" },
      { date: "2026-10-12", amount: -8.99, counterparty: "Kruidvat", description: "Kruidvat" },
    ]);
    expect(result.uncertain).toBe(0);
  });

  it("leest bedragen met een min- of plusteken en slaat saldoregels over", () => {
    const result = parseStatementLines([
      line(760, [40, "Beginsaldo 01-10-2026"], [400, "1.000,00"]),
      line(740, [40, "14-10-2026"], [100, "Albert Heijn"], [400, "-23,45"]),
      line(720, [40, "13-10-2026"], [100, "Salaris"], [400, "+3.250,00"]),
      line(700, [40, "Eindsaldo 14-10-2026"], [400, "4.226,55"]),
    ]);
    expect(result.rows.map((r) => [r.date, r.amount])).toEqual([
      ["2026-10-14", -23.45],
      ["2026-10-13", 3250],
    ]);
    expect(result.uncertain).toBe(0);
    expect(result.skipped).toBe(2);
  });

  it("negeert het saldo-bedrag naast de kolom Saldo", () => {
    const result = parseStatementLines([
      line(780, [40, "Overzicht 2026"]),
      line(740, [40, "Datum"], [100, "Omschrijving"], [380, "Bedrag"], [470, "Saldo"]),
      line(720, [40, "14 okt"], [100, "Albert Heijn"], [380, "-23,45"], [470, "976,55"]),
      line(700, [40, "15 okt"], [100, "Tikkie van Piet"], [380, "+10,00"], [470, "986,55"]),
    ]);
    expect(result.rows.map((r) => [r.date, r.amount])).toEqual([
      ["2026-10-14", -23.45],
      ["2026-10-15", 10],
    ]);
  });

  it("herkent Af en Bij als woord op de regel", () => {
    const result = parseStatementLines([
      line(740, [40, "14-10-2026"], [100, "Albert Heijn"], [380, "Af"], [420, "23,45"]),
      line(720, [40, "13-10-2026"], [100, "Salaris"], [380, "Bij"], [420, "3.250,00"]),
    ]);
    expect(result.rows.map((r) => r.amount)).toEqual([-23.45, 3250]);
    expect(result.uncertain).toBe(0);
  });

  it("neemt een tweede bedrag per regel als saldo als dat overal zo is", () => {
    const result = parseStatementLines([
      line(740, [40, "14-10-2026"], [100, "Albert Heijn"], [380, "-23,45"], [450, "976,55"]),
      line(720, [40, "15-10-2026"], [100, "Salaris"], [380, "3.250,00"], [450, "4.226,55"]),
    ]);
    expect(result.rows.map((r) => r.amount)).toEqual([-23.45, -3250]);
    expect(result.uncertain).toBe(1);
  });

  it("meldt regels waarvan af of bij onduidelijk is en neemt dan af aan", () => {
    const result = parseStatementLines([line(740, [40, "14-10-2026"], [100, "Onbekend"], [380, "12,00"])]);
    expect(result.rows[0].amount).toBe(-12);
    expect(result.uncertain).toBe(1);
  });

  it("laat regels zonder bedrag weg en geeft niets terug voor gewone tekst", () => {
    expect(parseStatementLines([line(740, [40, "Welkom bij uw afschrift"]), line(720, [40, "01-10-2026 t/m 31-10-2026"])])).toEqual({ rows: [], uncertain: 0, skipped: 1 });
  });
});
