export type Folder = { id: string; parent_id: string | null; name: string; created_at: string; deleted_at?: string | null };

export type DocumentRow = {
  id: string;
  name: string;
  note: string | null;
  storage_path: string;
  created_at: string;
  folder_id: string | null;
  deleted_at?: string | null;
  url: string | null;
};

/** Een item in de lijst rechts: een map of een bestand. De sleutel is "f:<id>" of "d:<id>". */
export type Item =
  | { kind: "folder"; key: string; id: string; name: string; date: string; folder: Folder }
  | { kind: "file"; key: string; id: string; name: string; date: string; doc: DocumentRow };

export type SortKey = "name" | "date" | "type";

export function folderKey(id: string) {
  return `f:${id}`;
}
export function fileKey(id: string) {
  return `d:${id}`;
}

export function splitKeys(keys: Iterable<string>) {
  const folderIds: string[] = [];
  const documentIds: string[] = [];
  for (const k of keys) {
    if (k.startsWith("f:")) folderIds.push(k.slice(2));
    else if (k.startsWith("d:")) documentIds.push(k.slice(2));
  }
  return { folderIds, documentIds };
}

export function extensionOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

const TYPE_LABELS: Record<string, string> = {
  pdf: "PDF-document",
  doc: "Word-document",
  docx: "Word-document",
  xls: "Excel-werkblad",
  xlsx: "Excel-werkblad",
  csv: "CSV-bestand",
  ppt: "PowerPoint-presentatie",
  pptx: "PowerPoint-presentatie",
  txt: "Tekstdocument",
  jpg: "JPG-afbeelding",
  jpeg: "JPG-afbeelding",
  png: "PNG-afbeelding",
  gif: "GIF-afbeelding",
  heic: "HEIC-afbeelding",
  webp: "WEBP-afbeelding",
  zip: "Gecomprimeerde map",
  eml: "E-mailbericht",
  msg: "Outlook-bericht",
};

export function typeLabel(item: Item) {
  if (item.kind === "folder") return "Bestandsmap";
  const ext = extensionOf(item.name);
  return TYPE_LABELS[ext] ?? (ext ? `${ext.toUpperCase()}-bestand` : "Bestand");
}

export type FileKind = "pdf" | "word" | "excel" | "powerpoint" | "image" | "text" | "archive" | "other";

export function fileKind(name: string): FileKind {
  const ext = extensionOf(name);
  if (ext === "pdf") return "pdf";
  if (ext === "doc" || ext === "docx" || ext === "odt" || ext === "rtf") return "word";
  if (ext === "xls" || ext === "xlsx" || ext === "csv" || ext === "ods") return "excel";
  if (ext === "ppt" || ext === "pptx") return "powerpoint";
  if (["jpg", "jpeg", "png", "gif", "heic", "webp", "bmp", "svg"].includes(ext)) return "image";
  if (ext === "txt" || ext === "md" || ext === "eml" || ext === "msg") return "text";
  if (ext === "zip" || ext === "rar" || ext === "7z") return "archive";
  return "other";
}

/** Mappen eerst, dan bestanden; binnen elke groep gesorteerd zoals gekozen (net als de Verkenner). */
export function sortItems(items: Item[], key: SortKey, dir: "asc" | "desc") {
  const factor = dir === "asc" ? 1 : -1;
  const collator = new Intl.Collator("nl", { numeric: true, sensitivity: "base" });
  return [...items].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
    let result = 0;
    if (key === "date") result = a.date.localeCompare(b.date);
    else if (key === "type") result = collator.compare(typeLabel(a), typeLabel(b));
    if (result === 0) result = collator.compare(a.name, b.name);
    return result * factor;
  });
}

/** Pad van de bovenste map naar de gegeven map (exclusief "Documenten" zelf). */
export function pathTo(folders: Folder[], id: string | null) {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const path: Folder[] = [];
  let current = id ? byId.get(id) : undefined;
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }
  return path;
}

/** De map zelf plus alle mappen eronder. */
export function subtreeIds(folders: Folder[], rootIds: (string | null)[]) {
  const result = new Set<string | null>(rootIds);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) {
      if (result.has(f.parent_id) && !result.has(f.id)) {
        result.add(f.id);
        grew = true;
      }
    }
  }
  return result;
}

/** Mag het geselecteerde naar deze map? Niet in zichzelf, niet in een eigen submap. */
export function canMoveInto(folders: Folder[], keys: Iterable<string>, targetId: string | null) {
  const { folderIds } = splitKeys(keys);
  if (folderIds.length === 0 || targetId === null) return true;
  return !subtreeIds(folders, folderIds).has(targetId);
}
