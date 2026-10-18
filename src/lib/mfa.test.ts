import { describe, expect, it } from "vitest";
import { hasVerifiedFactor, levelFromAccessToken, needsSecondStep, normalizeTotpCode } from "./mfa";

const token = (payload: object) => `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;

describe("levelFromAccessToken", () => {
  it("leest het niveau uit het toegangsbewijs", () => {
    expect(levelFromAccessToken(token({ aal: "aal1" }))).toBe("aal1");
    expect(levelFromAccessToken(token({ aal: "aal2" }))).toBe("aal2");
  });

  it("geeft null bij niets of rommel", () => {
    expect(levelFromAccessToken(null)).toBeNull();
    expect(levelFromAccessToken("")).toBeNull();
    expect(levelFromAccessToken("geen-token")).toBeNull();
    expect(levelFromAccessToken("a.%%%.c")).toBeNull();
    expect(levelFromAccessToken(token({ aal: "aal9" }))).toBeNull();
    expect(levelFromAccessToken(token({}))).toBeNull();
  });
});

describe("needsSecondStep", () => {
  const verified = [{ status: "verified" }];
  const unverified = [{ status: "unverified" }];

  it("vraagt om een code als tweestaps aan staat en de sessie nog op niveau 1 zit", () => {
    expect(needsSecondStep(token({ aal: "aal1" }), verified)).toBe(true);
    expect(needsSecondStep(null, verified)).toBe(true);
  });

  it("vraagt niet om een code na het invullen ervan", () => {
    expect(needsSecondStep(token({ aal: "aal2" }), verified)).toBe(false);
  });

  it("vraagt niet als tweestaps niet aan staat, ook niet bij een onafgemaakte start", () => {
    expect(needsSecondStep(token({ aal: "aal1" }), [])).toBe(false);
    expect(needsSecondStep(token({ aal: "aal1" }), undefined)).toBe(false);
    expect(needsSecondStep(token({ aal: "aal1" }), unverified)).toBe(false);
    expect(hasVerifiedFactor(unverified)).toBe(false);
  });
});

describe("normalizeTotpCode", () => {
  it("neemt 6 cijfers over, ook met spaties of een streepje", () => {
    expect(normalizeTotpCode("123456")).toBe("123456");
    expect(normalizeTotpCode(" 123 456 ")).toBe("123456");
    expect(normalizeTotpCode("123-456")).toBe("123456");
  });

  it("weigert alles anders", () => {
    for (const bad of ["", "12345", "1234567", "12345a", "abcdef"]) expect(normalizeTotpCode(bad)).toBeNull();
  });
});
