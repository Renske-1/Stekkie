import { describe, expect, it } from "vitest";
import { actionErrorMessage, isStaleActionError } from "./clientErrors";
import { UserError } from "./userError";

describe("isStaleActionError", () => {
  it("herkent de melding van een verouderde pagina", () => {
    expect(isStaleActionError(new Error('Server Action "40485f0684442b70b0f672240cadd27835641147b2" was not found on the server. Read more: https://nextjs.org/docs/messages/failed-to-find-server-action'))).toBe(true);
    expect(isStaleActionError(new Error("Failed to find Server Action"))).toBe(true);
  });

  it("laat andere fouten met rust", () => {
    expect(isStaleActionError(new Error("Dit bestaat al."))).toBe(false);
    expect(isStaleActionError(undefined)).toBe(false);
  });
});

describe("actionErrorMessage", () => {
  it("legt een verouderde pagina uit in gewone taal", () => {
    expect(actionErrorMessage(new Error('Server Action "abc" was not found on the server.'), "Opslaan mislukt.")).toMatch(/Ververs de pagina/);
  });

  it("toont de eigen melding of anders de standaardtekst", () => {
    expect(actionErrorMessage(new Error("Vul een naam in."), "Opslaan mislukt.")).toBe("Vul een naam in.");
    expect(actionErrorMessage("iets", "Opslaan mislukt.")).toBe("Opslaan mislukt.");
    expect(actionErrorMessage(undefined, "Opslaan mislukt.")).toBe("Opslaan mislukt.");
  });

  it("haalt de tekst van een serverfout uit het kenmerk, want de live versie verbergt de melding zelf", () => {
    const { digest } = new UserError("Kies minstens één maand.");
    const live = Object.assign(new Error("Minified React error #441"), { digest });
    expect(actionErrorMessage(live, "Opslaan mislukt.")).toBe("Kies minstens één maand.");
  });

  it("toont nooit een technische of Engelse melding", () => {
    expect(actionErrorMessage(Object.assign(new Error("Minified React error #441"), { digest: "123" }), "Opslaan mislukt.")).toBe("Opslaan mislukt.");
    expect(actionErrorMessage(new TypeError("Cannot read properties of null"), "Opslaan mislukt.")).toBe("Opslaan mislukt.");
    expect(actionErrorMessage(new TypeError("Failed to fetch"), "Opslaan mislukt.")).toMatch(/Geen verbinding/);
  });
});
