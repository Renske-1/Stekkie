import { describe, expect, it } from "vitest";
import { bufferMonths, bufferVerdict } from "./buffer";

describe("bufferMonths", () => {
  it("deelt het spaargeld door de maandelijkse lasten", () => {
    expect(bufferMonths(6000, 2000)).toBe(3);
    expect(bufferMonths(-50, 2000)).toBe(0);
  });

  it("geeft null zonder lasten", () => {
    expect(bufferMonths(1000, 0)).toBeNull();
  });
});

describe("bufferVerdict", () => {
  it("kent de trappen", () => {
    expect(bufferVerdict(0)).toBe("geen");
    expect(bufferVerdict(0.5)).toBe("dun");
    expect(bufferVerdict(2.9)).toBe("opbouwen");
    expect(bufferVerdict(3)).toBe("goed");
    expect(bufferVerdict(6)).toBe("goed");
    expect(bufferVerdict(6.1)).toBe("ruim");
  });
});
