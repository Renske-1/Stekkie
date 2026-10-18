import { describe, expect, it } from "vitest";
import { checkBackup } from "./backupCheck";

const NOW = new Date("2026-10-18T12:00:00Z");
const tables = ["a", "b"];

describe("checkBackup", () => {
  const good = { createdAt: "2026-10-12T03:00:00Z", users: [{ id: "1" }], tables: { a: [1, 2, 3], b: [] } };

  it("keurt een complete back-up goed", () => {
    const report = checkBackup(good, tables, { a: 3, b: 0 }, NOW);
    expect(report).toMatchObject({ readable: true, ok: true, ageDays: 6, users: 1, rowsInBackup: 3, missing: [] });
    expect(report.tables.map((t) => t.status)).toEqual(["ok", "ok"]);
  });

  it("meldt een tabel die in de back-up ontbreekt", () => {
    const report = checkBackup({ ...good, tables: { a: [1] } }, tables, { a: 1, b: 4 }, NOW);
    expect(report.ok).toBe(false);
    expect(report.missing).toEqual(["b"]);
  });

  it("is niet verontrust als er sinds de back-up rijen bij zijn gekomen", () => {
    expect(checkBackup(good, tables, { a: 40, b: 5 }, NOW).ok).toBe(true);
  });

  it("merkt op als de back-up meer rijen heeft dan er nu zijn", () => {
    const report = checkBackup(good, tables, { a: 1, b: 0 }, NOW);
    expect(report.tables[0].status).toBe("meer-dan-nu");
    expect(report.ok).toBe(true);
  });

  it("keurt kapotte inhoud af", () => {
    for (const bad of [null, "tekst", [], {}, { tables: "nee" }]) {
      const report = checkBackup(bad, tables, {}, NOW);
      expect(report.readable).toBe(false);
      expect(report.ok).toBe(false);
    }
  });

  it("wil een datum en minstens één account", () => {
    expect(checkBackup({ ...good, createdAt: "geen datum" }, tables, {}, NOW).ok).toBe(false);
    expect(checkBackup({ ...good, users: [] }, tables, {}, NOW).ok).toBe(false);
  });
});
