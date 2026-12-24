import { describe, expect, it } from "vitest";
import { describeError, shouldLogRequestError } from "./errorLog";
import { UserError } from "./userError";

describe("shouldLogRequestError", () => {
  it("logt altijd fouten bij het tonen van pagina's en routes", () => {
    expect(shouldLogRequestError(new Error("kapot"), "render")).toBe(true);
    expect(shouldLogRequestError(new Error("kapot"), "route")).toBe(true);
  });

  it("negeert bewuste gebruikersmeldingen uit server-acties", () => {
    expect(shouldLogRequestError(new UserError("Vul een geldig e-mailadres in."), "action")).toBe(false);
    expect(shouldLogRequestError(new Error("Failed to find Server Action"), "action")).toBe(false);
  });

  it("logt echte programmeerfouten uit server-acties wel", () => {
    expect(shouldLogRequestError(new TypeError("x is undefined"), "action")).toBe(true);
    expect(shouldLogRequestError(new Error("bucket not found"), "action")).toBe(true);
  });
});

describe("describeError", () => {
  it("haalt melding en digest eruit en kapt lange meldingen af", () => {
    const err = Object.assign(new Error("a".repeat(900)), { digest: "123" });
    const described = describeError(err);
    expect(described.message).toHaveLength(500);
    expect(described.digest).toBe("123");
  });

  it("kan met niet-Error waarden omgaan", () => {
    expect(describeError("tekst").message).toBe("tekst");
  });
});
