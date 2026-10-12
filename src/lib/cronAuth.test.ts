import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "./cronAuth";

describe("isAuthorizedCron", () => {
  it("accepteert alleen het juiste geheim", () => {
    expect(isAuthorizedCron("Bearer geheim", "geheim")).toBe(true);
    expect(isAuthorizedCron("Bearer anders", "geheim")).toBe(false);
    expect(isAuthorizedCron("Bearer geheim2", "geheim")).toBe(false);
    expect(isAuthorizedCron("geheim", "geheim")).toBe(false);
  });

  it("weigert zonder geheim of header, ook als beide ontbreken", () => {
    expect(isAuthorizedCron(null, "geheim")).toBe(false);
    expect(isAuthorizedCron("Bearer undefined", undefined)).toBe(false);
    expect(isAuthorizedCron("", "")).toBe(false);
  });
});
