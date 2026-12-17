import { describe, expect, it } from "vitest";
import { canMoveInto, pathTo, sortItems, subtreeIds, typeLabel, type Folder, type Item } from "./explorerUtils";

const folders: Folder[] = [
  { id: "a", parent_id: null, name: "Huis", created_at: "2026-01-01" },
  { id: "b", parent_id: "a", name: "Hypotheek", created_at: "2026-01-02" },
  { id: "c", parent_id: "b", name: "2026", created_at: "2026-01-03" },
  { id: "d", parent_id: null, name: "Auto", created_at: "2026-01-04" },
];

function file(id: string, name: string, date = "2026-02-01"): Item {
  return {
    kind: "file",
    key: `d:${id}`,
    id,
    name,
    date,
    doc: { id, name, note: null, storage_path: "", created_at: date, folder_id: null, url: null },
  };
}

function folder(f: Folder): Item {
  return { kind: "folder", key: `f:${f.id}`, id: f.id, name: f.name, date: f.created_at, folder: f };
}

describe("Documenten-verkenner", () => {
  it("geeft het pad naar een map", () => {
    expect(pathTo(folders, "c").map((f) => f.name)).toEqual(["Huis", "Hypotheek", "2026"]);
    expect(pathTo(folders, null)).toEqual([]);
  });

  it("vindt alle submappen", () => {
    expect([...subtreeIds(folders, ["a"])].sort()).toEqual(["a", "b", "c"]);
    expect(subtreeIds(folders, [null]).size).toBe(5);
  });

  it("laat een map niet in zichzelf of een submap zetten", () => {
    expect(canMoveInto(folders, ["f:a"], "c")).toBe(false);
    expect(canMoveInto(folders, ["f:a"], "a")).toBe(false);
    expect(canMoveInto(folders, ["f:b"], "d")).toBe(true);
    expect(canMoveInto(folders, ["d:x"], "c")).toBe(true);
  });

  it("zet mappen voor bestanden en sorteert natuurlijk", () => {
    const sorted = sortItems([file("1", "factuur 10.pdf"), folder(folders[3]), file("2", "factuur 9.pdf")], "name", "asc");
    expect(sorted.map((i) => i.name)).toEqual(["Auto", "factuur 9.pdf", "factuur 10.pdf"]);
    const desc = sortItems([file("1", "a.pdf"), folder(folders[3])], "name", "desc");
    expect(desc[0].kind).toBe("folder");
  });

  it("geeft het type zoals Windows", () => {
    expect(typeLabel(file("1", "Offerte.PDF"))).toBe("PDF-document");
    expect(typeLabel(file("2", "lijst.xlsx"))).toBe("Excel-werkblad");
    expect(typeLabel(file("3", "raar.abc"))).toBe("ABC-bestand");
    expect(typeLabel(folder(folders[0]))).toBe("Bestandsmap");
  });
});
