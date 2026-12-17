import { fileKind, type FileKind } from "./explorerUtils";

/** Gele map zoals in de Windows Verkenner. */
export function FolderIcon({ size = 20, open = false }: { size?: number; open?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M2.5 6.5A2 2 0 0 1 4.5 4.5h4.3l2 2h8.7a2 2 0 0 1 2 2v1H2.5z" fill="#e5a50a" />
      {open ? (
        <path d="M2.2 10h19.6a1 1 0 0 1 .97 1.24l-1.6 6.75A2 2 0 0 1 19.2 19.5H4.8a2 2 0 0 1-1.97-1.51L1.23 11.24A1 1 0 0 1 2.2 10z" fill="#f8cf5a" />
      ) : (
        <rect x="2.5" y="8.5" width="19" height="11" rx="2" fill="#f8cf5a" />
      )}
    </svg>
  );
}

const KIND_STYLE: Record<FileKind, { color: string; label: string }> = {
  pdf: { color: "#d93025", label: "PDF" },
  word: { color: "#2b579a", label: "W" },
  excel: { color: "#217346", label: "X" },
  powerpoint: { color: "#c43e1c", label: "P" },
  image: { color: "#8e44ad", label: "" },
  text: { color: "#6b7280", label: "TXT" },
  archive: { color: "#b7791f", label: "ZIP" },
  other: { color: "#6b7280", label: "" },
};

/** Bestandspictogram met een gekleurd label per soort (PDF rood, Word blauw, Excel groen, …). */
export function FileIcon({ name, size = 20 }: { name: string; size?: number }) {
  const kind = fileKind(name);
  const style = KIND_STYLE[kind];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M6 2.5h8.5L19.5 7.5V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5z" fill="#ffffff" stroke="#9ca3af" strokeWidth="1" />
      <path d="M14.5 2.5V6a1.5 1.5 0 0 0 1.5 1.5h3.5" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="1" />
      {kind === "image" ? (
        <>
          <rect x="7" y="10" width="10" height="8" rx="1" fill={style.color} opacity="0.15" />
          <path d="M7.5 17l3-3.5 2 2 1.5-1.5 2.5 3z" fill={style.color} />
          <circle cx="14.5" cy="12" r="1" fill={style.color} />
        </>
      ) : style.label ? (
        <>
          <rect x="2" y="12" width={style.label.length > 1 ? 14 : 9} height="7.5" rx="1.2" fill={style.color} />
          <text
            x={style.label.length > 1 ? 9 : 6.5}
            y="17.8"
            textAnchor="middle"
            fontSize={style.label.length > 1 ? 5.2 : 6}
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
            fill="#ffffff"
          >
            {style.label}
          </text>
        </>
      ) : (
        <path d="M8 11h8M8 14h8M8 17h5" stroke="#9ca3af" strokeWidth="1.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Kleine lijnpictogrammen voor de werkbalk. */
export function ToolIcon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={d} />
    </svg>
  );
}

export const ICONS = {
  back: "M19 12H5M11 6l-6 6 6 6",
  forward: "M5 12h14M13 6l6 6-6 6",
  up: "M12 19V5M6 11l6-6 6 6",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  newFolder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 10v6M9 13h6",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  cut: "M6 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8.1 8.1L20 20M8.1 15.9L20 4",
  paste: "M9 4h6v3H9zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2",
  rename: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  move: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 13h6M13 10l3 3-3 3",
  download: "M12 4v12M7 11l5 5 5-5M4 20h16",
  open: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
  sort: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3",
  details: "M4 6h16M4 12h16M4 18h16",
  tiles: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  chevron: "M9 6l6 6-6 6",
  chevronDown: "M6 9l6 6 6-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  photo: "M4 7h3l2-2h6l2 2h3v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  sidebar: "M4 5h16v14H4zM9 5v14",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  restore: "M4 10a8 8 0 1 1 2.3 5.7M4 4v6h6",
  selectAll: "M4 4h16v16H4zM8 12l3 3 5-6",
};
