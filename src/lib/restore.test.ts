import { describe, expect, it } from "vitest";
import { BACKUP_TABLES } from "./backup";
import { compareRows, NOT_RESTORED, RESTORE_PARTS } from "./restore";

describe("terugzetten", () => {
  it("weet van elke tabel in de back-up of hij terug te zetten is", () => {
    const known = [...RESTORE_PARTS.flatMap((p) => p.tables), ...NOT_RESTORED];
    expect([...known].sort()).toEqual(BACKUP_TABLES.map((t) => t.name).sort());
  });

  it("vindt wat weg is en wat is gewijzigd, alleen van het eigen huishouden", () => {
    const row = (id: string, extra = {}) => ({ id, user_id: "ik", name: id, months: [1, 2], ...extra });
    const result = compareRows([row("weg"), row("gelijk"), row("anders"), { ...row("ander-huis"), user_id: "buren" }], [row("gelijk", { nieuweKolom: 1 }), row("anders", { months: [1] }), row("nieuw")], "ik");
    expect(result.missing.map((r) => r.id)).toEqual(["weg"]);
    expect(result.changed.map((r) => r.id)).toEqual(["anders"]);
  });

  it("kan tegen een back-up zonder die tabel", () => {
    expect(compareRows(undefined, [], "ik")).toEqual({ missing: [], changed: [] });
  });
});
