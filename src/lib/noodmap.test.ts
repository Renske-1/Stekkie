import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CHAPTERS, chapterProgress, getBlock, getChapter, recordTitle, sanitizeFields, secretKeys, visibleFields } from "./noodmap";
import { decryptFields, decryptValue, encryptFields, encryptValue, isEncrypted, noodmapKey } from "./noodmapCrypto";

const personen = getBlock("personen")!.block;

describe("definities", () => {
  it("heeft unieke hoofdstukken en onderdelen, genummerd van 1", () => {
    expect(CHAPTERS.map((c) => c.number)).toEqual(CHAPTERS.map((_, i) => i + 1));
    const chapterIds = CHAPTERS.map((c) => c.id);
    expect(new Set(chapterIds).size).toBe(chapterIds.length);
    const blockIds = CHAPTERS.flatMap((c) => c.blocks.map((b) => b.id));
    expect(new Set(blockIds).size).toBe(blockIds.length);
  });

  it("heeft in elk onderdeel unieke veldnamen", () => {
    for (const chapter of CHAPTERS) {
      for (const block of chapter.blocks) {
        const keys = block.fields.map((f) => f.key);
        expect(new Set(keys).size, `${block.id}`).toBe(keys.length);
      }
    }
  });

  it("markeert BSN en IBAN als gevoelig, maar niet de naam", () => {
    expect(secretKeys(personen)).toContain("bsn");
    expect(secretKeys(personen)).not.toContain("naam");
    expect(secretKeys(getBlock("rekeningen")!.block)).toEqual(["iban"]);
  });

  it("vindt hoofdstukken en onderdelen op id", () => {
    expect(getChapter("contacten")?.title).toBe("Noodcontacten");
    expect(getBlock("rekeningen")?.chapter.id).toBe("geld");
    expect(getChapter("bestaat-niet")).toBeNull();
  });
});

describe("visibleFields", () => {
  it("toont schoolvelden alleen bij een kind", () => {
    expect(visibleFields(personen, { type: "Kind" }).map((f) => f.key)).toContain("school");
    expect(visibleFields(personen, { type: "Partner" }).map((f) => f.key)).not.toContain("school");
    expect(visibleFields(personen, { type: "Partner" }).map((f) => f.key)).toContain("burgerlijke_staat");
  });
});

describe("sanitizeFields", () => {
  it("houdt alleen bekende velden, getrimd", () => {
    const out = sanitizeFields(personen, { type: "Ik", naam: "  Renske  ", onbekend: "x", telefoon: "06 1234 5678" });
    expect(out).toEqual({ type: "Ik", naam: "Renske", telefoon: "06 1234 5678" });
  });

  it("laat velden weg die niet bij de soort persoon horen", () => {
    expect(sanitizeFields(personen, { type: "Partner", naam: "Tom", school: "De Regenboog" })).toEqual({ type: "Partner", naam: "Tom" });
  });

  it("weigert ongeldige datum, telefoon, e-mail en keuze", () => {
    expect(() => sanitizeFields(personen, { geboortedatum: "gisteren" })).toThrow(/datum/);
    expect(() => sanitizeFields(personen, { telefoon: "bel mij" })).toThrow(/telefoon/);
    expect(() => sanitizeFields(personen, { email: "geen-email" })).toThrow(/e-mail/);
    expect(() => sanitizeFields(personen, { type: "Buurman" })).toThrow(/Kies/);
  });

  it("weigert te lange tekst", () => {
    expect(() => sanitizeFields(personen, { naam: "a".repeat(201) })).toThrow(/te lang/);
  });

  it("zet een aangevinkt vakje om naar ja en laat een leeg vakje weg", () => {
    const contacten = getBlock("contacten")!.block;
    expect(sanitizeFields(contacten, { naam: "Oma", eerste: "on" })).toEqual({ naam: "Oma", eerste: "ja" });
    expect(sanitizeFields(contacten, { naam: "Oma", eerste: "" })).toEqual({ naam: "Oma" });
  });
});

describe("recordTitle en voortgang", () => {
  it("maakt een titel van de titelvelden", () => {
    expect(recordTitle(personen, { naam: "Emma", type: "Kind" })).toBe("Emma · Kind");
    expect(recordTitle(personen, {})).toBe("Zonder titel");
  });

  it("telt ingevulde onderdelen", () => {
    const chapter = getChapter("contacten")!;
    expect(chapterProgress(chapter, [])).toEqual({ total: 2, filled: 0 });
    expect(chapterProgress(chapter, [{ block: "contacten", fields: { naam: "Oma" } }])).toEqual({ total: 2, filled: 1 });
    expect(chapterProgress(chapter, [{ block: "contacten", fields: {} }])).toEqual({ total: 2, filled: 0 });
  });
});

describe("versleuteling", () => {
  const key = randomBytes(32);

  it("versleutelt en ontsleutelt", () => {
    const sealed = encryptValue("123456782", key);
    expect(isEncrypted(sealed)).toBe(true);
    expect(sealed).not.toContain("123456782");
    expect(decryptValue(sealed, key)).toBe("123456782");
  });

  it("geeft elke keer een andere versleutelde waarde", () => {
    expect(encryptValue("zelfde", key)).not.toBe(encryptValue("zelfde", key));
  });

  it("weigert een andere sleutel of een aangepaste waarde", () => {
    const sealed = encryptValue("geheim", key);
    expect(() => decryptValue(sealed, randomBytes(32))).toThrow();
    const tampered = sealed.slice(0, -2) + (sealed.endsWith("AA") ? "BB" : "AA");
    expect(() => decryptValue(tampered, key)).toThrow();
  });

  it("versleutelt alleen de gevoelige velden", () => {
    const out = encryptFields({ naam: "Emma", bsn: "123456782", leeg: "" }, ["bsn", "leeg"], key);
    expect(out.naam).toBe("Emma");
    expect(isEncrypted(out.bsn)).toBe(true);
    expect(out.leeg).toBe("");
    expect(decryptFields(out, key)).toEqual({ fields: { naam: "Emma", bsn: "123456782", leeg: "" }, unreadable: 0 });
  });

  it("laat onleesbare velden weg als de sleutel ontbreekt", () => {
    const out = encryptFields({ naam: "Emma", bsn: "123456782" }, ["bsn"], key);
    expect(decryptFields(out, null)).toEqual({ fields: { naam: "Emma" }, unreadable: 1 });
    expect(decryptFields(out, randomBytes(32))).toEqual({ fields: { naam: "Emma" }, unreadable: 1 });
  });

  it("accepteert alleen een sleutel van 32 bytes", () => {
    expect(noodmapKey(key.toString("base64"))).toEqual(key);
    expect(noodmapKey(randomBytes(16).toString("base64"))).toBeNull();
    expect(noodmapKey(undefined)).toBeNull();
    expect(noodmapKey("")).toBeNull();
  });
});
