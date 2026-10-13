import { describe, expect, it } from "vitest";
import { actionErrorMessage, isStaleActionError } from "./clientErrors";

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
});
