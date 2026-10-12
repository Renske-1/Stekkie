import { describe, expect, it } from "vitest";
import { detectMapping, normalizeRows, parseAmount, parseCsv, parseDate } from "./bankCsv";

const ING = `"Datum","Naam / Omschrijving","Rekening","Tegenrekening","Code","Af Bij","Bedrag (EUR)","Mutatiesoort","Mededelingen","Saldo na mutatie","Tag"
"20261001","Albert Heijn 1234","NL00INGB0001","","BA","Af","23,45","Betaalautomaat","Pasvolgnr: 001 01-10-2026","1.000,00",""
"20261002","Werkgever BV","NL00INGB0001","NL99ABNA0123","OV","Bij","2.450,00","Overschrijving","Salaris september","3.426,55",""
`;

const RABO = `"IBAN/BBAN","Munt","BIC","Volgnr","Datum","Rentedatum","Bedrag","Saldo na trn","Tegenrekening IBAN/BBAN","Naam tegenpartij","Naam uiteindelijke partij","Naam initiërende partij","BIC tegenpartij","Code","Batch ID","Transactiereferentie","Machtigingskenmerk","Incassant ID","Betalingskenmerk","Omschrijving-1","Omschrijving-2","Omschrijving-3","Reden retour","Oorspr bedrag","Oorspr munt","Koers"
"NL00RABO0001","EUR","RABONL2U","1","2026-10-03","2026-10-03","-89,95","+500,00","NL11INGB0002","Garage Jansen","","","","ba","","","","","","Beurt en banden","factuur 2026-17","","","","",""
`;

const BUNQ = `Date,Interest Date,Amount,Account,Counterparty,Name,Description
2026-10-05,2026-10-05,-12.50,NL00BUNQ0001,NL22RABO0003,Bakker Piet,Brood en gebak
2026-10-06,2026-10-06,1250.00,NL00BUNQ0001,NL33INGB0004,Opdrachtgever,Factuur 12
`;

describe("parseAmount", () => {
  it("leest Nederlandse en Engelse notatie", () => {
    expect(parseAmount("1.234,56")).toBe(1234.56);
    expect(parseAmount("-12,34")).toBe(-12.34);
    expect(parseAmount("+500,00")).toBe(500);
    expect(parseAmount("12.34")).toBe(12.34);
    expect(parseAmount("1,234.56")).toBe(1234.56);
    expect(parseAmount("€ 5,00")).toBe(5);
    expect(parseAmount("1.234")).toBe(1234);
  });

  it("geeft null voor tekst", () => {
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

describe("parseDate", () => {
  it("herkent de gangbare datumnotaties", () => {
    expect(parseDate("20261231")).toBe("2026-12-31");
    expect(parseDate("2026-12-31")).toBe("2026-12-31");
    expect(parseDate("31-12-2026")).toBe("2026-12-31");
    expect(parseDate("31/12/2026")).toBe("2026-12-31");
    expect(parseDate("1-2-26")).toBe("2026-02-01");
  });

  it("weigert onmogelijke datums", () => {
    expect(parseDate("2026-02-30")).toBeNull();
    expect(parseDate("morgen")).toBeNull();
  });
});

describe("parseCsv", () => {
  it("leest aanhalingstekens, komma's binnen velden en verschillende scheidingstekens", () => {
    const table = parseCsv('a;b;c\n"x;y";"he said ""hi""";3\n');
    expect(table.headers).toEqual(["a", "b", "c"]);
    expect(table.rows).toEqual([["x;y", 'he said "hi"', "3"]]);
  });

  it("negeert een BOM, lege regels en Windows-regeleinden", () => {
    const table = parseCsv("\uFEFFa,b\r\n1,2\r\n\r\n3,4\r\n");
    expect(table.headers).toEqual(["a", "b"]);
    expect(table.rows).toEqual([["1", "2"], ["3", "4"]]);
  });
});

describe("ING", () => {
  const table = parseCsv(ING);
  const mapping = detectMapping(table.headers);
  const { rows, skipped } = normalizeRows(table, mapping);

  it("herkent de kolommen", () => {
    expect(table.headers[mapping.date!]).toBe("Datum");
    expect(table.headers[mapping.amount!]).toBe("Bedrag (EUR)");
    expect(table.headers[mapping.signColumn!]).toBe("Af Bij");
    expect(table.headers[mapping.counterparty!]).toBe("Naam / Omschrijving");
  });

  it("maakt van Af negatief en van Bij positief", () => {
    expect(skipped).toBe(0);
    expect(rows[0]).toMatchObject({ date: "2026-10-01", amount: -23.45, counterparty: "Albert Heijn 1234" });
    expect(rows[1]).toMatchObject({ date: "2026-10-02", amount: 2450 });
    expect(rows[1].description).toContain("Salaris september");
  });
});

describe("Rabobank", () => {
  const table = parseCsv(RABO);
  const mapping = detectMapping(table.headers);
  const { rows } = normalizeRows(table, mapping);

  it("gebruikt Datum (niet Rentedatum) en voegt de omschrijvingen samen", () => {
    expect(table.headers[mapping.date!]).toBe("Datum");
    expect(rows[0]).toMatchObject({ date: "2026-10-03", amount: -89.95, counterparty: "Garage Jansen" });
    expect(rows[0].description).toBe("Beurt en banden factuur 2026-17");
  });
});

describe("bunq", () => {
  const table = parseCsv(BUNQ);
  const { rows } = normalizeRows(table, detectMapping(table.headers));

  it("leest punt-decimalen en gebruikt Name als tegenpartij", () => {
    expect(rows[0]).toMatchObject({ date: "2026-10-05", amount: -12.5, counterparty: "Bakker Piet", description: "Brood en gebak" });
    expect(rows[1].amount).toBe(1250);
  });
});

describe("normalizeRows", () => {
  it("slaat regels zonder datum of bedrag over", () => {
    const table = parseCsv("Datum,Bedrag\n2026-10-01,5,00\n,10\nabc,3\n2026-10-02,7");
    const { rows, skipped } = normalizeRows(table, detectMapping(table.headers));
    expect(rows.map((r) => r.amount)).toContain(7);
    expect(skipped).toBeGreaterThanOrEqual(2);
  });

  it("slaat alles over als datum of bedrag niet herkend is", () => {
    const table = parseCsv("a,b\n1,2");
    const { rows, skipped } = normalizeRows(table, detectMapping(table.headers));
    expect(rows).toHaveLength(0);
    expect(skipped).toBe(1);
  });
});

describe("withOccurrences", () => {
  it("nummert identieke regels over het hele bestand", async () => {
    const { withOccurrences } = await import("./bankCsv");
    const row = { date: "2026-10-01", amount: -5, counterparty: "Bakker", description: "" };
    const result = withOccurrences([row, { ...row, amount: -6 }, row]);
    expect(result.map((r) => r.occurrence)).toEqual([1, 1, 2]);
  });
});
