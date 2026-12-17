"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import { uploadFile } from "@/lib/supabase/upload";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import {
  addDocument,
  createFolder,
  deleteItems,
  getDocumentDownloadUrl,
  getDocumentUrl,
  moveDocumentToFotos,
  moveItems,
  emptyTrash,
  restoreItems,
  trashItems,
  renameDocument,
  renameFolder,
  updateDocument,
} from "./actions";
import { FileIcon, FolderIcon, ICONS, ToolIcon } from "./ExplorerIcons";
import {
  canMoveInto,
  extensionOf,
  fileKey,
  folderKey,
  pathTo,
  sortItems,
  splitKeys,
  subtreeIds,
  typeLabel,
  type DocumentRow,
  type Folder,
  type Item,
  type SortKey,
} from "./explorerUtils";

const DRAG_TYPE = "application/x-stekkie-items";
const VIEW_STORAGE_KEY = "stekkie-documenten-weergave";

/** Speciale "map" voor de prullenbak. */
const TRASH = "__prullenbak__";

type View = "details" | "tiles";
type MenuState = { x: number; y: number; key: string | null } | null;
type ToolbarMenu = { kind: "new" | "sort" | "view"; x: number; y: number } | null;
type Dialog =
  | { type: "delete"; keys: string[] }
  | { type: "empty" }
  | { type: "move"; keys: string[] }
  | { type: "properties"; key: string }
  | null;

export default function Explorer({
  folders: allFolders,
  documents: allDocuments,
  foldersEnabled,
  loadedAt,
  onChanged,
  insecure = false,
}: {
  folders: Folder[];
  documents: DocumentRow[];
  foldersEnabled: boolean;
  loadedAt: number;
  onChanged: () => Promise<void>;
  /** Geen toegangscode ingesteld: klein linkje in de statusbalk. */
  insecure?: boolean;
}) {
  // Wat in de prullenbak ligt telt niet mee in de gewone mappen en lijsten.
  const folders = useMemo(() => allFolders.filter((f) => !f.deleted_at), [allFolders]);
  const documents = useMemo(() => allDocuments.filter((d) => !d.deleted_at), [allDocuments]);
  const { showToast } = useToast();
  const rootRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const renameTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [currentId, setCurrentId] = useState<string | null>(null);
  const [history, setHistory] = useState<{ stack: (string | null)[]; index: number }>({ stack: [null], index: 0 });
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [view, setView] = useState<View>(() => {
    if (typeof window === "undefined") return "details";
    return window.localStorage.getItem(VIEW_STORAGE_KEY) === "tiles" ? "tiles" : "details";
  });
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "name", dir: "asc" });
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState<MenuState>(null);
  const [toolbarMenu, setToolbarMenu] = useState<ToolbarMenu>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [dragKeys, setDragKeys] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<string[]>([]);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);
  const [touch, setTouch] = useState(false);

  // Op een telefoon/tablet opent één tik een map of bestand (dubbelklikken bestaat daar niet).
  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    const update = () => setTouch(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Menu's sluiten bij klikken ergens anders of scrollen.
  useEffect(() => {
    if (!menu && !toolbarMenu) return;
    const close = () => {
      setMenu(null);
      setToolbarMenu(null);
    };
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu, toolbarMenu]);

  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const inTrash = currentId === TRASH;
  const current = currentId && !inTrash ? (folderById.get(currentId) ?? null) : null;
  // Is de map waar je in stond verwijderd (bv. door je partner), dan terug naar boven.
  const effectiveCurrentId = currentId && current ? currentId : null;
  const crumbs = pathTo(folders, effectiveCurrentId);
  const currentName = inTrash ? "Prullenbak" : (current?.name ?? "Documenten");

  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, Folder[]>();
    for (const f of folders) {
      const list = map.get(f.parent_id) ?? [];
      list.push(f);
      map.set(f.parent_id, list);
    }
    const collator = new Intl.Collator("nl", { numeric: true, sensitivity: "base" });
    for (const list of map.values()) list.sort((a, b) => collator.compare(a.name, b.name));
    return map;
  }, [folders]);

  const allItems = useMemo(() => {
    const map = new Map<string, Item>();
    for (const f of allFolders) map.set(folderKey(f.id), { kind: "folder", key: folderKey(f.id), id: f.id, name: f.name, date: f.created_at, folder: f });
    for (const d of allDocuments) map.set(fileKey(d.id), { kind: "file", key: fileKey(d.id), id: d.id, name: d.name, date: d.created_at, doc: d });
    return map;
  }, [allFolders, allDocuments]);

  /**
   * Bovenste niveau van de prullenbak: wat los is verwijderd. Wat samen met een map is verwijderd (zelfde tijdstip)
   * zit "in" die map en komt ook samen met die map terug. Datum = wanneer het is verwijderd.
   */
  const trashList = useMemo(() => {
    const byId = new Map(allFolders.map((f) => [f.id, f]));
    const list: Item[] = [];
    for (const f of allFolders) {
      if (!f.deleted_at) continue;
      if (f.parent_id && byId.get(f.parent_id)?.deleted_at === f.deleted_at) continue;
      list.push({ kind: "folder", key: folderKey(f.id), id: f.id, name: f.name, date: f.deleted_at, folder: f });
    }
    for (const d of allDocuments) {
      if (!d.deleted_at) continue;
      if (d.folder_id && byId.get(d.folder_id)?.deleted_at === d.deleted_at) continue;
      list.push({ kind: "file", key: fileKey(d.id), id: d.id, name: d.name, date: d.deleted_at, doc: d });
    }
    return list;
  }, [allFolders, allDocuments]);

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    let list: Item[];
    if (inTrash) {
      list = term ? trashList.filter((i) => i.name.toLowerCase().includes(term)) : trashList;
    } else if (term) {
      // Zoeken gaat, net als in Windows, door de huidige map én alle submappen.
      const scope = subtreeIds(folders, [effectiveCurrentId]);
      list = [...allItems.values()].filter((item) => {
        if ((item.kind === "folder" ? item.folder.deleted_at : item.doc.deleted_at)) return false;
        const parent = item.kind === "folder" ? item.folder.parent_id : item.doc.folder_id;
        const inScope = scope.has(foldersEnabled ? parent : null) || !foldersEnabled;
        const haystack = item.kind === "file" ? `${item.name} ${item.doc.note ?? ""}` : item.name;
        return inScope && haystack.toLowerCase().includes(term);
      });
    } else {
      list = [
        ...(childrenByParent.get(effectiveCurrentId) ?? []).map((f) => allItems.get(folderKey(f.id))!),
        ...documents
          .filter((d) => !foldersEnabled || (d.folder_id && folderById.has(d.folder_id) ? d.folder_id : null) === effectiveCurrentId)
          .map((d) => allItems.get(fileKey(d.id))!),
      ];
    }
    return sortItems(list, sort.key, sort.dir);
  }, [search, inTrash, trashList, folders, effectiveCurrentId, allItems, childrenByParent, documents, foldersEnabled, folderById, sort]);

  const visibleSelection = items.filter((i) => selected.has(i.key));
  const single = visibleSelection.length === 1 ? visibleSelection[0] : null;

  // ---------- Navigeren ----------

  function goTo(id: string | null, { record = true } = {}) {
    setCurrentId(id);
    setSelected(new Set());
    setAnchor(null);
    setRenaming(null);
    setSearch("");
    setTreeOpen(false);
    if (id) {
      // Bovenliggende mappen in de boom openklappen, zodat je ziet waar je bent.
      setExpanded((prev) => {
        const next = new Set(prev);
        for (const f of pathTo(folders, id)) if (f.id !== id) next.add(f.id);
        return next;
      });
    }
    if (record) {
      setHistory((h) => {
        if (h.stack[h.index] === id) return h;
        const stack = [...h.stack.slice(0, h.index + 1), id];
        return { stack, index: stack.length - 1 };
      });
    }
  }

  const canBack = history.index > 0;
  const canForward = history.index < history.stack.length - 1;

  function goBack() {
    if (!canBack) return;
    const index = history.index - 1;
    setHistory({ ...history, index });
    goTo(history.stack[index], { record: false });
  }

  function goForward() {
    if (!canForward) return;
    const index = history.index + 1;
    setHistory({ ...history, index });
    goTo(history.stack[index], { record: false });
  }

  function goUp() {
    if (inTrash) goTo(null);
    else if (effectiveCurrentId) goTo(current?.parent_id ?? null);
  }

  async function refresh() {
    setBusy("Vernieuwen…");
    try {
      await onChanged();
    } finally {
      setBusy(null);
    }
  }

  // ---------- Openen en downloaden ----------

  async function openFile(doc: DocumentRow) {
    // Links zijn 5 minuten geldig; is de lijst ouder, dan eerst een verse link halen. Het venster openen we
    // meteen (anders blokkeert Safari het als pop-up) en sturen het daarna naar de nieuwe link.
    const fresh = linksStillValid(loadedAt);
    if (fresh && doc.url) {
      window.open(doc.url, "_blank", "noopener");
      return;
    }
    const win = window.open("", "_blank");
    const url = await getDocumentUrl(doc.storage_path);
    if (url && win) win.location.href = url;
    else {
      win?.close();
      showToast("Dit bestand kon niet worden geopend.", "error");
    }
  }

  function openItem(item: Item) {
    if (item.kind === "folder" && item.folder.deleted_at) showToast("Zet de map eerst terug om hem te openen.");
    else if (item.kind === "folder") goTo(item.id);
    else void openFile(item.doc);
  }

  async function download(doc: DocumentRow) {
    const url = await getDocumentDownloadUrl(doc.storage_path, doc.name);
    if (url) window.location.assign(url);
    else showToast("Downloaden mislukt.", "error");
  }

  /** Naam wijzigen starten. Staat de map niet in de lijst rechts (bv. diep in de boom), dan eerst naar de map erboven. */
  function startRename(key: string) {
    const item = allItems.get(key);
    if (!item || inTrash) return;
    if (!items.some((i) => i.key === key)) {
      goTo(item.kind === "folder" ? item.folder.parent_id : item.doc.folder_id);
    }
    setSelected(new Set([key]));
    setRenaming(key);
  }

  function cancelSlowClick() {
    if (renameTimer.current) clearTimeout(renameTimer.current);
    renameTimer.current = null;
  }

  // ---------- Selecteren ----------

  function handleItemClick(e: React.MouseEvent, item: Item, index: number) {
    e.stopPropagation();
    if (renaming) return;
    cancelSlowClick();
    // Zoals Windows: nog een keer (rustig) klikken op een al geselecteerd item = naam wijzigen.
    const plain = !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if (plain && !touch && !inTrash && selected.size === 1 && selected.has(item.key)) {
      renameTimer.current = setTimeout(() => startRename(item.key), 600);
      return;
    }
    if (touch && !e.ctrlKey && !e.metaKey && !e.shiftKey && selected.size === 0) {
      openItem(item);
      return;
    }
    if (e.shiftKey && anchor !== null) {
      const [from, to] = anchor < index ? [anchor, index] : [index, anchor];
      const range = items.slice(from, to + 1).map((i) => i.key);
      setSelected(new Set(e.ctrlKey || e.metaKey ? [...selected, ...range] : range));
      return;
    }
    if (e.ctrlKey || e.metaKey || (touch && selected.size > 0)) {
      const next = new Set(selected);
      if (next.has(item.key)) next.delete(item.key);
      else next.add(item.key);
      setSelected(next);
      setAnchor(index);
      return;
    }
    setSelected(new Set([item.key]));
    setAnchor(index);
  }

  function handleContextMenu(e: React.MouseEvent, item: Item | null, index?: number) {
    e.preventDefault();
    e.stopPropagation();
    setToolbarMenu(null);
    if (item && !selected.has(item.key)) {
      setSelected(new Set([item.key]));
      if (index !== undefined) setAnchor(index);
    }
    if (!item) setSelected(new Set());
    setMenu({ x: e.clientX, y: e.clientY, key: item?.key ?? null });
  }

  function openMenuFromButton(e: React.MouseEvent, item: Item, index: number) {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!selected.has(item.key)) {
      setSelected(new Set([item.key]));
      setAnchor(index);
    }
    setMenu({ x: rect.right, y: rect.bottom, key: item.key });
  }

  // ---------- Acties ----------

  async function run(label: string, action: () => Promise<void>, success?: string) {
    setBusy(label);
    try {
      await action();
      await onChanged();
      if (success) showToast(success);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Er ging iets mis.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function newFolder() {
    if (!foldersEnabled) {
      showToast("Mappen werken zodra de database-update voor Documenten in mappen is gedraaid.", "error");
      return;
    }
    setBusy("Map maken…");
    try {
      const folder = await createFolder("Nieuwe map", effectiveCurrentId);
      await onChanged();
      setSearch("");
      setSelected(new Set([folderKey(folder.id)]));
      setRenaming(folderKey(folder.id));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Map maken mislukt.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function commitRename(item: Item, value: string) {
    setRenaming(null);
    const name = value.trim();
    if (!name || name === item.name) return;
    await run(
      "Naam wijzigen…",
      () => (item.kind === "folder" ? renameFolder(item.id, name) : renameDocument(item.id, name)),
    );
  }

  async function moveTo(keys: string[], targetId: string | null) {
    if (!foldersEnabled) return;
    if (!canMoveInto(folders, keys, targetId)) {
      showToast("Een map kan niet in zichzelf of in een eigen submap worden gezet.", "error");
      return;
    }
    // Wat al in de doelmap staat hoeft niet te verhuizen.
    const toMove = keys.filter((k) => {
      const item = allItems.get(k);
      if (!item) return false;
      const parent = item.kind === "folder" ? item.folder.parent_id : item.doc.folder_id;
      return parent !== targetId && !(item.kind === "folder" && item.id === targetId);
    });
    if (toMove.length === 0) return;
    const { documentIds, folderIds } = splitKeys(toMove);
    const target = targetId ? (folderById.get(targetId)?.name ?? "map") : "Documenten";
    await run(
      "Verplaatsen…",
      () => moveItems(documentIds, folderIds, targetId),
      `${toMove.length === 1 ? "1 item" : `${toMove.length} items`} verplaatst naar ${target}.`,
    );
    setSelected(new Set());
  }

  function cut(keys: string[]) {
    if (!foldersEnabled || keys.length === 0) return;
    setClipboard(keys);
    showToast(`${keys.length === 1 ? "1 item" : `${keys.length} items`} geknipt. Ga naar een map en kies Plakken.`);
  }

  async function paste(targetId: string | null = effectiveCurrentId) {
    if (clipboard.length === 0) return;
    const keys = clipboard.filter((k) => allItems.has(k));
    setClipboard([]);
    await moveTo(keys, targetId);
  }

  /** Gewoon verwijderen = naar de prullenbak, net als in Windows (zonder extra vraag). */
  async function trash(keys: string[]) {
    if (keys.length === 0) return;
    const { documentIds, folderIds } = splitKeys(keys);
    setClipboard((c) => c.filter((k) => !keys.includes(k)));
    await run(
      "Naar prullenbak…",
      () => trashItems(documentIds, folderIds),
      keys.length === 1 ? "Verplaatst naar de prullenbak." : `${keys.length} items naar de prullenbak verplaatst.`,
    );
    setSelected(new Set());
  }

  async function restore(keys: string[]) {
    if (keys.length === 0) return;
    const { documentIds, folderIds } = splitKeys(keys);
    await run(
      "Terugzetten…",
      () => restoreItems(documentIds, folderIds),
      keys.length === 1 ? "Teruggezet." : `${keys.length} items teruggezet.`,
    );
    setSelected(new Set());
  }

  async function confirmEmptyTrash() {
    setDialog(null);
    await run("Prullenbak leegmaken…", () => emptyTrash(), "De prullenbak is leeggemaakt.");
    setSelected(new Set());
  }

  async function confirmDelete(keys: string[]) {
    setDialog(null);
    const { documentIds, folderIds } = splitKeys(keys);
    await run(
      "Verwijderen…",
      () => deleteItems(documentIds, folderIds),
      keys.length === 1 ? "Verwijderd." : `${keys.length} items verwijderd.`,
    );
    setSelected(new Set());
  }

  async function uploadFiles(files: File[], folderId: string | null) {
    if (files.length === 0) return;
    const failed: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setBusy(files.length === 1 ? `${file.name} uploaden…` : `Uploaden ${i + 1} van ${files.length}…`);
      try {
        const path = await uploadFile("documenten", "", file);
        const meta = new FormData();
        meta.set("path", path);
        meta.set("name", file.name);
        if (foldersEnabled && folderId) meta.set("folder_id", folderId);
        await addDocument(meta);
      } catch (err) {
        failed.push(`${file.name}: ${err instanceof Error ? err.message : "mislukt"}`);
      }
    }
    await onChanged();
    setBusy(null);
    if (failed.length > 0) showToast(failed.join(" · "), "error");
    else showToast(files.length === 1 ? "Bestand geüpload." : `${files.length} bestanden geüpload.`);
  }

  async function moveToFotos(doc: DocumentRow) {
    await run("Verplaatsen…", () => moveDocumentToFotos(doc.id, doc.storage_path, doc.name), "Verplaatst naar Bouwfoto's.");
  }

  // ---------- Slepen ----------

  function handleDragStart(e: React.DragEvent, item: Item) {
    if (!foldersEnabled || renaming || inTrash) {
      e.preventDefault();
      return;
    }
    const keys = selected.has(item.key) ? items.filter((i) => selected.has(i.key)).map((i) => i.key) : [item.key];
    if (!selected.has(item.key)) setSelected(new Set([item.key]));
    setDragKeys(keys);
    e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(keys));
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragEnd() {
    setDragKeys([]);
    setDropTarget(null);
  }

  /** Props om iets een plek te maken waar je bestanden/mappen op kunt laten vallen. */
  function dropProps(targetId: string | null, highlightKey: string) {
    return {
      onDragOver: (e: React.DragEvent) => {
        const types = Array.from(e.dataTransfer.types);
        const internal = types.includes(DRAG_TYPE);
        const external = types.includes("Files") && targetId !== TRASH;
        if (internal && !canMoveInto(folders, dragKeys, targetId)) return;
        if (internal && dragKeys.includes(highlightKey)) return;
        if (!internal && !external) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = internal ? "move" : "copy";
        if (dropTarget !== highlightKey) setDropTarget(highlightKey);
      },
      onDragLeave: (e: React.DragEvent) => {
        if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) {
          setDropTarget((t) => (t === highlightKey ? null : t));
        }
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDropTarget(null);
        const raw = e.dataTransfer.getData(DRAG_TYPE);
        if (raw && targetId === TRASH) {
          void trash(JSON.parse(raw) as string[]);
        } else if (raw) {
          void moveTo(JSON.parse(raw) as string[], targetId);
        } else if (e.dataTransfer.files.length > 0 && targetId !== TRASH) {
          void uploadFiles(Array.from(e.dataTransfer.files), targetId);
        }
        setDragKeys([]);
      },
    };
  }

  // ---------- Toetsenbord ----------

  function handleKeyDown(e: React.KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || dialog) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const keys = visibleSelection.map((i) => i.key);

    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      if (e.altKey && e.key === "ArrowUp") {
        e.preventDefault();
        goUp();
        return;
      }
      if (items.length === 0) return;
      e.preventDefault();
      const lastIndex = anchor ?? -1;
      let index =
        e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key === "ArrowDown" ? lastIndex + 1 : lastIndex - 1;
      index = Math.max(0, Math.min(items.length - 1, index));
      setSelected(new Set([items[index].key]));
      setAnchor(index);
      return;
    }
    if (e.altKey && e.key === "ArrowLeft") return void (e.preventDefault(), goBack());
    if (e.altKey && e.key === "ArrowRight") return void (e.preventDefault(), goForward());
    if (e.key === "Backspace") return void (e.preventDefault(), goBack());
    if (e.key === "Enter" && single) return void (e.preventDefault(), openItem(single));
    if (e.key === "F5") return void (e.preventDefault(), refresh());
    if (e.key === "Delete" && keys.length > 0) {
      e.preventDefault();
      // Shift+Delete (of in de prullenbak) = definitief, na een vraag; anders naar de prullenbak.
      if (inTrash || e.shiftKey) setDialog({ type: "delete", keys });
      else void trash(keys);
      return;
    }
    if (ctrl && e.key.toLowerCase() === "a") return void (e.preventDefault(), setSelected(new Set(items.map((i) => i.key))));
    if (inTrash) return;
    if (e.key === "F2" && single) return void (e.preventDefault(), startRename(single.key));
    if (e.key === "Escape") {
      setSelected(new Set());
      setClipboard([]);
      return;
    }
    if (ctrl && e.key.toLowerCase() === "x") return void (e.preventDefault(), cut(keys));
    if (ctrl && e.key.toLowerCase() === "v") return void (e.preventDefault(), paste());
    if (ctrl && e.shiftKey && e.key.toLowerCase() === "n") return void (e.preventDefault(), newFolder());
  }

  function changeView(next: View) {
    setView(next);
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  }

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "date" ? "desc" : "asc" }));
  }

  // ---------- Weergave ----------

  const menuItem = menu?.key ? allItems.get(menu.key) : null;
  // Rechtsklik in de boom op een map die rechts niet in beeld is: dan alleen die map.
  const menuKeys = menu?.key
    ? visibleSelection.some((i) => i.key === menu.key)
      ? visibleSelection.map((i) => i.key)
      : [menu.key]
    : [];
  const selectionCount = visibleSelection.length;

  function openToolbarMenu(e: React.MouseEvent, kind: "new" | "sort" | "view") {
    e.stopPropagation();
    setMenu(null);
    // Vast gepositioneerd onder de knop, zodat het menu niet wordt afgeknipt door de (scrollbare) werkbalk.
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setToolbarMenu(toolbarMenu?.kind === kind ? null : { kind, x: rect.left, y: rect.bottom + 4 });
  }

  const selectedKeys = visibleSelection.map((i) => i.key);

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-fullpage=""
      className="flex h-[calc(100dvh-4rem)] min-h-[420px] flex-col overflow-hidden border-t border-border bg-[var(--color-surface-solid)] text-sm outline-none md:h-dvh md:border-t-0"
    >
      {/* Navigatiebalk: terug/vooruit/omhoog, adresbalk en zoeken */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-2">
        <NavButton label="Terug (Alt+←)" icon={ICONS.back} disabled={!canBack} onClick={goBack} />
        <NavButton label="Vooruit (Alt+→)" icon={ICONS.forward} disabled={!canForward} onClick={goForward} />
        <NavButton label="Naar bovenliggende map (Alt+↑)" icon={ICONS.up} disabled={!effectiveCurrentId && !inTrash} onClick={goUp} />
        <NavButton label="Vernieuwen (F5)" icon={ICONS.refresh} onClick={refresh} />

        <nav
          aria-label="Adresbalk"
          className="order-last flex min-w-0 basis-full items-center gap-0.5 overflow-x-auto rounded-md border border-border bg-[var(--color-bg)] px-2 py-1 sm:order-none sm:basis-0 sm:flex-1"
        >
          {inTrash ? (
            <>
              <span className="text-muted">
                <ToolIcon d={ICONS.trash} />
              </span>
              <Crumb label="Prullenbak" active highlighted={false} onClick={() => goTo(TRASH)} />
            </>
          ) : (
            <>
              <FolderIcon size={16} />
              <Crumb label="Documenten" active={!effectiveCurrentId} highlighted={dropTarget === "crumb:root"} onClick={() => goTo(null)} {...dropProps(null, "crumb:root")} />
              {crumbs.map((f) => (
                <span key={f.id} className="flex items-center gap-0.5">
                  <span className="text-muted">
                    <ToolIcon d={ICONS.chevron} size={12} />
                  </span>
                  <Crumb label={f.name} active={f.id === effectiveCurrentId} highlighted={dropTarget === `crumb:${f.id}`} onClick={() => goTo(f.id)} {...dropProps(f.id, `crumb:${f.id}`)} />
                </span>
              ))}
            </>
          )}
        </nav>

        <label className="ml-auto flex w-full min-w-0 items-center gap-2 rounded-md border border-border bg-[var(--color-bg)] px-2 py-1 sm:ml-0 sm:w-64">
          <span className="text-muted">
            <ToolIcon d={ICONS.search} size={14} />
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelected(new Set());
            }}
            placeholder={`Zoeken in ${currentName}`}
            className="min-w-0 flex-1 bg-transparent py-0.5 outline-none placeholder:text-muted"
          />
        </label>
      </div>

      {/* Opdrachtbalk */}
      <div className="flex items-center gap-0.5 overflow-x-auto border-b border-border px-2 py-1.5">
        <button
          type="button"
          onClick={() => setTreeOpen((o) => !o)}
          className="mr-1 inline-flex items-center rounded-md p-1.5 hover:bg-black/5 md:hidden dark:hover:bg-white/10"
          aria-label="Mappen tonen"
          title="Mappen"
        >
          <ToolIcon d={ICONS.sidebar} />
        </button>
        {inTrash ? (
          <>
            <CommandButton icon={ICONS.trash} label="Prullenbak leegmaken" disabled={trashList.length === 0} onClick={() => setDialog({ type: "empty" })} />
            <Separator />
            <CommandButton icon={ICONS.restore} label="Terugzetten" disabled={selectionCount === 0} onClick={() => restore(selectedKeys)} />
            <CommandButton icon={ICONS.close} label="Definitief verwijderen" hideLabel disabled={selectionCount === 0} onClick={() => setDialog({ type: "delete", keys: selectedKeys })} />
          </>
        ) : (
          <>
            <CommandButton icon={ICONS.plus} label="Nieuw" dropdown primary onClick={(e) => openToolbarMenu(e, "new")} />
            <Separator />
            <CommandButton icon={ICONS.cut} label="Knippen" hideLabel disabled={!foldersEnabled || selectionCount === 0} onClick={() => cut(selectedKeys)} />
            <CommandButton icon={ICONS.paste} label="Plakken" hideLabel disabled={clipboard.length === 0} onClick={() => paste()} />
            <CommandButton icon={ICONS.rename} label="Naam wijzigen" disabled={!single} onClick={() => single && startRename(single.key)} />
            <CommandButton icon={ICONS.move} label="Verplaatsen naar" hideLabel disabled={!foldersEnabled || selectionCount === 0} onClick={() => setDialog({ type: "move", keys: selectedKeys })} />
            <CommandButton icon={ICONS.trash} label="Verwijderen" hideLabel disabled={selectionCount === 0} onClick={() => trash(selectedKeys)} />
          </>
        )}
        <Separator />
        <CommandButton icon={ICONS.sort} label="Sorteren" dropdown onClick={(e) => openToolbarMenu(e, "sort")} />
        <CommandButton icon={view === "details" ? ICONS.details : ICONS.tiles} label="Weergave" dropdown onClick={(e) => openToolbarMenu(e, "view")} />
        <span className="ml-auto" />
        {single && !inTrash && (
          <CommandButton icon={ICONS.info} label="Eigenschappen" hideLabel onClick={() => setDialog({ type: "properties", key: single.key })} />
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void uploadFiles(files, effectiveCurrentId);
          }}
        />
      </div>

      {toolbarMenu && (
        <ContextMenu x={toolbarMenu.x} y={toolbarMenu.y}>
          {toolbarMenu.kind === "new" && (
            <>
              <MenuEntry icon={<FolderIcon size={16} />} label="Map" shortcut="Ctrl+Shift+N" disabled={!foldersEnabled} onClick={newFolder} />
              <MenuEntry icon={<ToolIcon d={ICONS.upload} />} label="Bestanden uploaden…" onClick={() => fileInputRef.current?.click()} />
            </>
          )}
          {toolbarMenu.kind === "sort" && (
            <>
              <MenuEntry label="Naam" checked={sort.key === "name"} onClick={() => setSort({ key: "name", dir: sort.dir })} />
              <MenuEntry label={inTrash ? "Verwijderd op" : "Datum toegevoegd"} checked={sort.key === "date"} onClick={() => setSort({ key: "date", dir: sort.dir })} />
              <MenuEntry label="Type" checked={sort.key === "type"} onClick={() => setSort({ key: "type", dir: sort.dir })} />
              <MenuDivider />
              <MenuEntry label="Oplopend" checked={sort.dir === "asc"} onClick={() => setSort({ ...sort, dir: "asc" })} />
              <MenuEntry label="Aflopend" checked={sort.dir === "desc"} onClick={() => setSort({ ...sort, dir: "desc" })} />
            </>
          )}
          {toolbarMenu.kind === "view" && (
            <>
              <MenuEntry icon={<ToolIcon d={ICONS.tiles} />} label="Grote pictogrammen" checked={view === "tiles"} onClick={() => changeView("tiles")} />
              <MenuEntry icon={<ToolIcon d={ICONS.details} />} label="Details" checked={view === "details"} onClick={() => changeView("details")} />
            </>
          )}
        </ContextMenu>
      )}

      {/* Mappenboom links, inhoud rechts */}
      <div className="relative flex min-h-0 flex-1">
        {treeOpen && <div className="absolute inset-0 z-10 bg-black/20 md:hidden" onClick={() => setTreeOpen(false)} />}
        <aside
          aria-label="Navigatievenster"
          className={`${treeOpen ? "absolute inset-y-0 left-0 z-20 flex w-64 shadow-xl" : "hidden"} min-h-0 shrink-0 flex-col overflow-y-auto border-r border-border bg-[var(--color-surface-solid)] py-2 md:static md:flex md:w-60 md:shadow-none`}
        >
          <TreeRow
            depth={0}
            label="Documenten"
            active={!effectiveCurrentId && !inTrash}
            hasChildren={(childrenByParent.get(null)?.length ?? 0) > 0}
            isExpanded
            highlighted={dropTarget === "tree:root"}
            onSelect={() => goTo(null)}
            onContextMenu={(e) => {
              goTo(null);
              handleContextMenu(e, null);
            }}
            dropProps={dropProps(null, "tree:root")}
          />
          {!foldersEnabled && (
            <p className="px-4 py-2 text-xs text-muted">Mappen werken zodra de database-update voor Documenten in mappen is gedraaid.</p>
          )}
          <FolderTree
            parentId={null}
            depth={1}
            childrenByParent={childrenByParent}
            expanded={expanded}
            setExpanded={setExpanded}
            currentId={effectiveCurrentId}
            dropTarget={dropTarget}
            clipboard={clipboard}
            onSelect={(id) => goTo(id)}
            onContextMenu={(e, id) => {
              e.preventDefault();
              e.stopPropagation();
              setSelected(new Set([folderKey(id)]));
              setMenu({ x: e.clientX, y: e.clientY, key: folderKey(id) });
            }}
            onDragStart={(e, id) => handleDragStart(e, allItems.get(folderKey(id))!)}
            onDragEnd={handleDragEnd}
            dropProps={(id) => dropProps(id, `tree:${id}`)}
          />
          <div className="mx-3 my-2 h-px bg-[var(--color-border)]" />
          <TreeRow
            depth={0}
            label={trashList.length > 0 ? `Prullenbak (${trashList.length})` : "Prullenbak"}
            icon={<ToolIcon d={ICONS.trash} size={18} />}
            active={inTrash}
            hasChildren={false}
            isExpanded={false}
            highlighted={dropTarget === "tree:trash"}
            onSelect={() => goTo(TRASH)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goTo(TRASH);
              setMenu({ x: e.clientX, y: e.clientY, key: null });
            }}
            dropProps={dropProps(TRASH, "tree:trash")}
          />
        </aside>

        <section
          aria-label={`Inhoud van ${currentName}`}
          className={`relative min-h-0 flex-1 overflow-auto ${dropTarget === "list" ? "bg-[var(--huis-accent)]/5 ring-2 ring-inset ring-[var(--huis-accent)]/40" : ""}`}
          onClick={() => {
            if (!renaming) setSelected(new Set());
          }}
          onContextMenu={(e) => handleContextMenu(e, null)}
          {...(inTrash ? {} : dropProps(effectiveCurrentId, "list"))}
        >
          {items.length === 0 ? (
            <EmptyState searching={!!search.trim()} trash={inTrash} onUpload={() => fileInputRef.current?.click()} />
          ) : view === "details" ? (
            <table className="w-full table-fixed border-collapse select-none">
              <thead className="sticky top-0 z-[1] bg-[var(--color-surface-solid)]">
                <tr className="border-b border-border text-left text-xs text-muted">
                  <SortHeader label="Naam" active={sort.key === "name"} dir={sort.dir} onClick={() => toggleSort("name")} className="w-auto pl-4" />
                  <SortHeader label={inTrash ? "Verwijderd op" : "Datum toegevoegd"} active={sort.key === "date"} dir={sort.dir} onClick={() => toggleSort("date")} className="hidden w-40 sm:table-cell" />
                  <SortHeader label="Type" active={sort.key === "type"} dir={sort.dir} onClick={() => toggleSort("type")} className="hidden w-44 md:table-cell" />
                  <th className="hidden w-60 px-3 py-2 font-normal lg:table-cell">{inTrash ? "Oorspronkelijke locatie" : "Notitie"}</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const isSelected = selected.has(item.key);
                  const isDrop = dropTarget === item.key;
                  const isCut = clipboard.includes(item.key);
                  const location = search.trim() && !inTrash ? locationLabel(folders, item) : null;
                  return (
                    <tr
                      key={item.key}
                      draggable={foldersEnabled && !inTrash && renaming !== item.key}
                      onDragStart={(e) => handleDragStart(e, item)}
                      onDragEnd={handleDragEnd}
                      {...(item.kind === "folder" && !inTrash ? dropProps(item.id, item.key) : {})}
                      onClick={(e) => handleItemClick(e, item, index)}
                      onDoubleClick={() => {
                        cancelSlowClick();
                        if (!touch && renaming !== item.key) openItem(item);
                      }}
                      onContextMenu={(e) => handleContextMenu(e, item, index)}
                      aria-selected={isSelected}
                      className={`group cursor-default ${isCut ? "opacity-50" : ""} ${
                        isDrop
                          ? "bg-[var(--huis-accent)]/20 outline outline-1 -outline-offset-1 outline-[var(--huis-accent)]"
                          : isSelected
                            ? "bg-[var(--huis-accent)]/15"
                            : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      <td className="py-1.5 pl-4 pr-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {item.kind === "folder" ? <FolderIcon open={isDrop} /> : <FileIcon name={item.name} />}
                          <div className="min-w-0 flex-1">
                            {renaming === item.key ? (
                              <RenameInput item={item} onDone={(value) => commitRename(item, value)} onCancel={() => setRenaming(null)} />
                            ) : (
                              <span className="block truncate" title={item.name}>
                                {item.name}
                              </span>
                            )}
                            {location && <span className="block truncate text-xs text-muted">{location}</span>}
                            {item.kind === "file" && item.doc.note && (
                              <span className="block truncate text-xs text-muted lg:hidden">{item.doc.note}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-3 py-1.5 text-muted sm:table-cell">{formatDate(item.date)}</td>
                      <td className="hidden truncate px-3 py-1.5 text-muted md:table-cell">{typeLabel(item)}</td>
                      {inTrash ? (
                        <td className="hidden truncate px-3 py-1.5 text-muted lg:table-cell">{locationLabel(allFolders, item)}</td>
                      ) : (
                        <td className="hidden truncate px-3 py-1.5 text-muted lg:table-cell" title={item.kind === "file" ? (item.doc.note ?? "") : ""}>
                          {item.kind === "file" ? item.doc.note : ""}
                        </td>
                      )}
                      <td className="pr-2 text-right">
                        <button
                          type="button"
                          aria-label={`Opties voor ${item.name}`}
                          onClick={(e) => openMenuFromButton(e, item, index)}
                          className="rounded p-1 text-muted opacity-100 hover:bg-black/10 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-white/10"
                        >
                          <ToolIcon d={ICONS.more} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <ul role="listbox" aria-multiselectable="true" aria-label="Bestanden en mappen" className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-1 p-3 select-none">
              {items.map((item, index) => {
                const isSelected = selected.has(item.key);
                const isDrop = dropTarget === item.key;
                return (
                  <li
                    key={item.key}
                    role="option"
                    draggable={foldersEnabled && !inTrash && renaming !== item.key}
                    onDragStart={(e) => handleDragStart(e, item)}
                    onDragEnd={handleDragEnd}
                    {...(item.kind === "folder" && !inTrash ? dropProps(item.id, item.key) : {})}
                    onClick={(e) => handleItemClick(e, item, index)}
                    onDoubleClick={() => {
                        cancelSlowClick();
                        if (!touch && renaming !== item.key) openItem(item);
                      }}
                    onContextMenu={(e) => handleContextMenu(e, item, index)}
                    aria-selected={isSelected}
                    title={item.kind === "file" && item.doc.note ? `${item.name}\n${item.doc.note}` : item.name}
                    className={`flex cursor-default flex-col items-center gap-1 rounded-md border px-2 py-3 text-center ${clipboard.includes(item.key) ? "opacity-50" : ""} ${
                      isDrop
                        ? "border-[var(--huis-accent)] bg-[var(--huis-accent)]/20"
                        : isSelected
                          ? "border-[var(--huis-accent)]/40 bg-[var(--huis-accent)]/15"
                          : "border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    {item.kind === "folder" ? <FolderIcon size={48} open={isDrop} /> : <FileIcon name={item.name} size={48} />}
                    {renaming === item.key ? (
                      <RenameInput item={item} onDone={(value) => commitRename(item, value)} onCancel={() => setRenaming(null)} />
                    ) : (
                      <span className={`w-full break-words text-xs leading-snug ${isSelected ? "" : "line-clamp-2"}`}>{item.name}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Statusbalk */}
      <div className="flex items-center gap-3 border-t border-border px-4 py-1.5 text-xs text-muted">
        <span>{items.length === 1 ? "1 item" : `${items.length} items`}</span>
        {selectionCount > 0 && (
          <>
            <span aria-hidden="true">|</span>
            <span>{selectionCount === 1 ? "1 item geselecteerd" : `${selectionCount} items geselecteerd`}</span>
          </>
        )}
        {busy && <span className="ml-auto animate-pulse text-[var(--huis-accent)]">{busy}</span>}
        {!busy && touch && selectionCount === 0 && items.length > 0 && <span className="ml-auto">Tik om te openen, ⋯ voor meer opties</span>}
        {!busy && !touch && insecure && (
          <a href="/dashboard/beheer/toegangscode" className="ml-auto hover:text-[var(--huis-accent)] hover:underline" title="Stel een toegangscode in om Documenten extra te beveiligen">
            Niet beveiligd met een toegangscode
          </a>
        )}
      </div>

      {/* Rechtermuisknop-menu */}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y}>
          {menuItem && inTrash ? (
            <>
              {menuItem.kind === "file" && <MenuEntry icon={<ToolIcon d={ICONS.open} />} label="Openen" onClick={() => openItem(menuItem)} />}
              <MenuEntry icon={<ToolIcon d={ICONS.restore} />} label="Terugzetten" bold onClick={() => restore(menuKeys)} />
              <MenuDivider />
              <MenuEntry icon={<ToolIcon d={ICONS.close} />} label="Definitief verwijderen" shortcut="Del" onClick={() => setDialog({ type: "delete", keys: menuKeys })} />
            </>
          ) : inTrash ? (
            <>
              <MenuEntry icon={<ToolIcon d={ICONS.restore} />} label="Alle items terugzetten" disabled={trashList.length === 0} onClick={() => restore(trashList.map((i) => i.key))} />
              <MenuEntry icon={<ToolIcon d={ICONS.trash} />} label="Prullenbak leegmaken" disabled={trashList.length === 0} onClick={() => setDialog({ type: "empty" })} />
              <MenuDivider />
              <MenuEntry icon={<ToolIcon d={ICONS.refresh} />} label="Vernieuwen" onClick={refresh} />
              <MenuEntry icon={<ToolIcon d={ICONS.selectAll} />} label="Alles selecteren" shortcut="Ctrl+A" onClick={() => setSelected(new Set(items.map((i) => i.key)))} />
            </>
          ) : menuItem ? (
            <>
              <MenuEntry icon={<ToolIcon d={ICONS.open} />} label="Openen" bold onClick={() => openItem(menuItem)} />
              {menuItem.kind === "file" && (
                <MenuEntry icon={<ToolIcon d={ICONS.download} />} label="Downloaden" onClick={() => download(menuItem.doc)} />
              )}
              <MenuDivider />
              <MenuEntry icon={<ToolIcon d={ICONS.cut} />} label="Knippen" shortcut="Ctrl+X" disabled={!foldersEnabled} onClick={() => cut(menuKeys)} />
              {menuItem.kind === "folder" && clipboard.length > 0 && (
                <MenuEntry icon={<ToolIcon d={ICONS.paste} />} label="Plakken in deze map" onClick={() => paste(menuItem.id)} />
              )}
              <MenuEntry icon={<ToolIcon d={ICONS.move} />} label="Verplaatsen naar…" disabled={!foldersEnabled} onClick={() => setDialog({ type: "move", keys: menuKeys })} />
              {menuKeys.length === 1 && (
                <MenuEntry icon={<ToolIcon d={ICONS.rename} />} label="Naam wijzigen" shortcut="F2" onClick={() => startRename(menuItem.key)} />
              )}
              <MenuEntry icon={<ToolIcon d={ICONS.trash} />} label="Verwijderen" shortcut="Del" onClick={() => trash(menuKeys)} />
              {menuItem.kind === "file" && menuKeys.length === 1 && (
                <>
                  <MenuDivider />
                  <MenuEntry icon={<ToolIcon d={ICONS.photo} />} label="Naar Bouwfoto's" onClick={() => moveToFotos(menuItem.doc)} />
                </>
              )}
              {menuKeys.length === 1 && (
                <>
                  <MenuDivider />
                  <MenuEntry icon={<ToolIcon d={ICONS.info} />} label="Eigenschappen" onClick={() => setDialog({ type: "properties", key: menuItem.key })} />
                </>
              )}
            </>
          ) : (
            <>
              <MenuEntry icon={<ToolIcon d={view === "details" ? ICONS.tiles : ICONS.details} />} label={view === "details" ? "Grote pictogrammen" : "Details"} onClick={() => changeView(view === "details" ? "tiles" : "details")} />
              <MenuEntry icon={<ToolIcon d={ICONS.refresh} />} label="Vernieuwen" onClick={refresh} />
              <MenuDivider />
              <MenuEntry icon={<ToolIcon d={ICONS.paste} />} label="Plakken" shortcut="Ctrl+V" disabled={clipboard.length === 0} onClick={() => paste()} />
              <MenuDivider />
              <MenuEntry icon={<FolderIcon size={16} />} label="Nieuwe map" disabled={!foldersEnabled} onClick={newFolder} />
              <MenuEntry icon={<ToolIcon d={ICONS.upload} />} label="Bestanden uploaden…" onClick={() => fileInputRef.current?.click()} />
              <MenuDivider />
              <MenuEntry icon={<ToolIcon d={ICONS.selectAll} />} label="Alles selecteren" shortcut="Ctrl+A" onClick={() => setSelected(new Set(items.map((i) => i.key)))} />
            </>
          )}
        </ContextMenu>
      )}

      <EditDialog
        open={dialog?.type === "delete"}
        onClose={() => setDialog(null)}
        title={dialog?.type === "delete" && dialog.keys.length > 1 ? "Items definitief verwijderen" : "Definitief verwijderen"}
      >
        {dialog?.type === "delete" && <DeleteConfirm keys={dialog.keys} allItems={allItems} folders={allFolders} documents={allDocuments} onCancel={() => setDialog(null)} onConfirm={() => confirmDelete(dialog.keys)} />}
      </EditDialog>

      <EditDialog open={dialog?.type === "empty"} onClose={() => setDialog(null)} title="Prullenbak leegmaken">
        {dialog?.type === "empty" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Weet je zeker dat je {trashList.length === 1 ? "dit item" : `deze ${trashList.length} items`} definitief wilt verwijderen?
            </p>
            <p className="text-xs text-muted">Dit kan niet ongedaan worden gemaakt.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setDialog(null)} className="w-fit">
                Annuleren
              </Button>
              <Button type="button" variant="danger" onClick={confirmEmptyTrash} className="w-fit">
                Leegmaken
              </Button>
            </div>
          </div>
        )}
      </EditDialog>

      <EditDialog open={dialog?.type === "move"} onClose={() => setDialog(null)} title="Verplaatsen naar">
        {dialog?.type === "move" && (
          <MovePicker
            keys={dialog.keys}
            folders={folders}
            childrenByParent={childrenByParent}
            startId={effectiveCurrentId}
            onCancel={() => setDialog(null)}
            onMove={(target) => {
              setDialog(null);
              void moveTo(dialog.keys, target);
            }}
          />
        )}
      </EditDialog>

      <EditDialog open={dialog?.type === "properties"} onClose={() => setDialog(null)} title="Eigenschappen">
        {dialog?.type === "properties" && allItems.get(dialog.key) && (
          <Properties
            item={allItems.get(dialog.key)!}
            folders={folders}
            documents={documents}
            onClose={() => setDialog(null)}
            onSaved={async () => {
              setDialog(null);
              await onChanged();
              showToast("Opgeslagen.");
            }}
          />
        )}
      </EditDialog>
    </div>
  );
}

// ---------- Onderdelen ----------

function linksStillValid(loadedAt: number) {
  return Date.now() - loadedAt < 4 * 60 * 1000;
}

function locationLabel(folders: Folder[], item: Item) {
  const parent = item.kind === "folder" ? item.folder.parent_id : item.doc.folder_id;
  return ["Documenten", ...pathTo(folders, parent).map((f) => f.name)].join(" › ");
}

function NavButton({ label, icon, disabled, onClick }: { label: string; icon: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="rounded-md p-1.5 hover:bg-black/5 disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-white/10"
    >
      <ToolIcon d={icon} />
    </button>
  );
}

function Crumb({
  label,
  active,
  highlighted,
  onClick,
  ...drop
}: {
  label: string;
  active: boolean;
  highlighted: boolean;
  onClick: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...drop}
      aria-current={active ? "page" : undefined}
      className={`max-w-[12rem] truncate rounded px-1.5 py-0.5 hover:bg-black/5 dark:hover:bg-white/10 ${active ? "font-medium" : ""} ${highlighted ? "bg-[var(--huis-accent)]/20" : ""}`}
    >
      {label}
    </button>
  );
}

function CommandButton({
  icon,
  label,
  onClick,
  disabled,
  dropdown,
  primary,
  hideLabel,
}: {
  icon: string;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  disabled?: boolean;
  dropdown?: boolean;
  primary?: boolean;
  hideLabel?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 whitespace-nowrap hover:bg-black/5 disabled:opacity-35 disabled:hover:bg-transparent dark:hover:bg-white/10 ${primary ? "font-medium text-[var(--huis-accent)]" : ""}`}
    >
      <ToolIcon d={icon} />
      <span className={hideLabel ? "hidden lg:inline" : ""}>{label}</span>
      {dropdown && <ToolIcon d={ICONS.chevronDown} size={12} />}
    </button>
  );
}

function Separator() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-[var(--color-border)]" />;
}

function ContextMenu({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  // Binnen het scherm houden, zoals Windows het menu ook omklapt bij de rand.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = y + rect.height > window.innerHeight - 8 ? Math.max(8, y - rect.height) : y;
    setPos({ left, top });
  }, [x, y]);

  return (
    <div
      ref={ref}
      role="menu"
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: pos.left, top: pos.top }}
      className="fixed z-50 min-w-56 rounded-lg border border-border bg-[var(--color-surface-solid)] p-1 text-sm shadow-xl"
    >
      {children}
    </div>
  );
}

function MenuEntry({
  icon,
  label,
  shortcut,
  onClick,
  disabled,
  checked,
  bold,
}: {
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick: () => void;
  disabled?: boolean;
  checked?: boolean;
  bold?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        // Eerst het menu sluiten (via het klik-event op window), dan de actie uitvoeren.
        window.dispatchEvent(new Event("click"));
        onClick();
      }}
      className={`flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left hover:bg-black/5 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10 ${bold ? "font-semibold" : ""}`}
    >
      <span className="flex w-4 justify-center text-muted">{checked !== undefined ? (checked ? "●" : "") : icon}</span>
      <span className="flex-1">{label}</span>
      {shortcut && <span className="hidden text-xs text-muted sm:inline">{shortcut}</span>}
    </button>
  );
}

function MenuDivider() {
  return <div className="my-1 h-px bg-[var(--color-border)]" />;
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  className = "",
}: {
  label: string;
  active: boolean;
  dir: "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  return (
    <th className={`px-3 py-0 font-normal ${className}`} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-1 py-2 text-left hover:text-[var(--color-fg)]">
        {label}
        {active && <span className="text-[10px]">{dir === "asc" ? "▲" : "▼"}</span>}
      </button>
    </th>
  );
}

function RenameInput({ item, onDone, onCancel }: { item: Item; onDone: (value: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const doneRef = useRef(false);

  // Zoals Windows: alleen de naam selecteren, niet de extensie (.pdf).
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    input.focus();
    const ext = item.kind === "file" ? extensionOf(item.name) : "";
    input.setSelectionRange(0, ext ? item.name.length - ext.length - 1 : item.name.length);
  }, [item]);

  function finish(value: string | null) {
    if (doneRef.current) return;
    doneRef.current = true;
    if (value === null) onCancel();
    else onDone(value);
  }

  return (
    <input
      ref={ref}
      defaultValue={item.name}
      aria-label="Nieuwe naam"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value);
        if (e.key === "Escape") finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
      className="w-full rounded-sm border border-[var(--huis-accent)] bg-[var(--color-surface-solid)] px-1 py-0.5 text-sm outline-none"
    />
  );
}

function TreeRow({
  depth,
  label,
  icon,
  active,
  hasChildren,
  isExpanded,
  highlighted,
  dimmed,
  onSelect,
  onToggle,
  onContextMenu,
  draggable,
  onDragStart,
  onDragEnd,
  dropProps,
}: {
  depth: number;
  label: string;
  icon?: React.ReactNode;
  active: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
  highlighted: boolean;
  dimmed?: boolean;
  onSelect: () => void;
  onToggle?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  dropProps: { onDragOver: (e: React.DragEvent) => void; onDragLeave: (e: React.DragEvent) => void; onDrop: (e: React.DragEvent) => void };
}) {
  return (
    <div
      role="treeitem"
      aria-selected={active}
      aria-expanded={hasChildren ? isExpanded : undefined}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      {...dropProps}
      onClick={onSelect}
      onContextMenu={onContextMenu}
      style={{ paddingLeft: 6 + depth * 14 }}
      className={`mx-1 flex cursor-default items-center gap-1 rounded-md py-1 pr-2 select-none ${dimmed ? "opacity-50" : ""} ${
        highlighted
          ? "bg-[var(--huis-accent)]/20 outline outline-1 outline-[var(--huis-accent)]"
          : active
            ? "bg-[var(--huis-accent)]/15 font-medium"
            : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
      }`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={isExpanded ? "Inklappen" : "Uitklappen"}
        onClick={(e) => {
          e.stopPropagation();
          onToggle?.();
        }}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted hover:bg-black/10 dark:hover:bg-white/10 ${hasChildren && onToggle ? "" : "invisible"}`}
      >
        <span className={`transition-transform ${isExpanded ? "rotate-90" : ""}`}>
          <ToolIcon d={ICONS.chevron} size={12} />
        </span>
      </button>
      {icon ?? <FolderIcon size={18} open={active || highlighted} />}
      <span className="truncate" title={label}>
        {label}
      </span>
    </div>
  );
}

function FolderTree({
  parentId,
  depth,
  childrenByParent,
  expanded,
  setExpanded,
  currentId,
  dropTarget,
  clipboard,
  onSelect,
  onContextMenu,
  onDragStart,
  onDragEnd,
  dropProps,
}: {
  parentId: string | null;
  depth: number;
  childrenByParent: Map<string | null, Folder[]>;
  expanded: Set<string>;
  setExpanded: React.Dispatch<React.SetStateAction<Set<string>>>;
  currentId: string | null;
  dropTarget: string | null;
  clipboard: string[];
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  dropProps: (id: string) => {
    onDragOver: (e: React.DragEvent) => void;
    onDragLeave: (e: React.DragEvent) => void;
    onDrop: (e: React.DragEvent) => void;
  };
}) {
  const children = childrenByParent.get(parentId) ?? [];
  if (children.length === 0) return null;
  return (
    <div role="group">
      {children.map((f) => {
        const hasChildren = (childrenByParent.get(f.id)?.length ?? 0) > 0;
        const isExpanded = expanded.has(f.id);
        return (
          <div key={f.id}>
            <TreeRow
              depth={depth}
              label={f.name}
              active={currentId === f.id}
              hasChildren={hasChildren}
              isExpanded={isExpanded}
              highlighted={dropTarget === `tree:${f.id}`}
              dimmed={clipboard.includes(folderKey(f.id))}
              onSelect={() => onSelect(f.id)}
              onToggle={() =>
                setExpanded((prev) => {
                  const next = new Set(prev);
                  if (next.has(f.id)) next.delete(f.id);
                  else next.add(f.id);
                  return next;
                })
              }
              onContextMenu={(e) => onContextMenu(e, f.id)}
              draggable
              onDragStart={(e) => onDragStart(e, f.id)}
              onDragEnd={onDragEnd}
              dropProps={dropProps(f.id)}
            />
            {isExpanded && (
              <FolderTree
                parentId={f.id}
                depth={depth + 1}
                childrenByParent={childrenByParent}
                expanded={expanded}
                setExpanded={setExpanded}
                currentId={currentId}
                dropTarget={dropTarget}
                clipboard={clipboard}
                onSelect={onSelect}
                onContextMenu={onContextMenu}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                dropProps={dropProps}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function EmptyState({ searching, trash, onUpload }: { searching: boolean; trash: boolean; onUpload: () => void }) {
  return (
    <div className="flex h-full min-h-60 flex-col items-center justify-center gap-3 px-6 text-center text-muted">
      {trash ? <ToolIcon d={ICONS.trash} size={56} /> : <FolderIcon size={56} />}
      {searching ? (
        <p>Geen items gevonden die aan je zoekopdracht voldoen.</p>
      ) : trash ? (
        <>
          <p>De prullenbak is leeg.</p>
          <p className="text-xs">Wat je verwijdert komt eerst hier, zodat je het nog kunt terugzetten.</p>
        </>
      ) : (
        <>
          <p>Deze map is leeg.</p>
          <p className="text-xs">Sleep bestanden hierheen of</p>
          <Button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpload();
            }}
            className="w-fit"
          >
            Bestanden uploaden
          </Button>
        </>
      )}
    </div>
  );
}

function DeleteConfirm({
  keys,
  allItems,
  folders,
  documents,
  onCancel,
  onConfirm,
}: {
  keys: string[];
  allItems: Map<string, Item>;
  folders: Folder[];
  documents: DocumentRow[];
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { folderIds } = splitKeys(keys);
  const inside = subtreeIds(folders, folderIds);
  const nestedFiles = folderIds.length > 0 ? documents.filter((d) => d.folder_id && inside.has(d.folder_id)).length : 0;
  const nestedFolders = folderIds.length > 0 ? inside.size - folderIds.length : 0;
  const first = allItems.get(keys[0]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        {keys.length === 1 && first
          ? `Weet je zeker dat je "${first.name}" definitief wilt verwijderen?`
          : `Weet je zeker dat je deze ${keys.length} items definitief wilt verwijderen?`}
      </p>
      {(nestedFiles > 0 || nestedFolders > 0) && (
        <p className="rounded-md bg-[var(--color-danger)]/10 px-3 py-2 text-sm text-danger">
          Alles wat erin staat wordt ook verwijderd
          {nestedFiles > 0 && ` (${nestedFiles === 1 ? "1 bestand" : `${nestedFiles} bestanden`}`}
          {nestedFiles > 0 && nestedFolders > 0 && ", "}
          {nestedFiles === 0 && nestedFolders > 0 && " ("}
          {nestedFolders > 0 && (nestedFolders === 1 ? "1 submap" : `${nestedFolders} submappen`)}
          ).
        </p>
      )}
      <p className="text-xs text-muted">Dit kan niet ongedaan worden gemaakt.</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="w-fit">
          Annuleren
        </Button>
        <Button type="button" variant="danger" onClick={onConfirm} className="w-fit">
          Verwijderen
        </Button>
      </div>
    </div>
  );
}

function MovePicker({
  keys,
  folders,
  childrenByParent,
  startId,
  onCancel,
  onMove,
}: {
  keys: string[];
  folders: Folder[];
  childrenByParent: Map<string | null, Folder[]>;
  startId: string | null;
  onCancel: () => void;
  onMove: (target: string | null) => void;
}) {
  const [target, setTarget] = useState<string | null>(startId);
  const blocked = subtreeIds(folders, splitKeys(keys).folderIds);

  function renderLevel(parentId: string | null, depth: number): React.ReactNode {
    return (childrenByParent.get(parentId) ?? []).map((f) => (
      <div key={f.id}>
        <PickRow depth={depth} label={f.name} active={target === f.id} disabled={blocked.has(f.id)} onClick={() => setTarget(f.id)} />
        {renderLevel(f.id, depth + 1)}
      </div>
    ));
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Kies waar {keys.length === 1 ? "dit item" : `deze ${keys.length} items`} naartoe moet{keys.length === 1 ? "" : "en"}.
      </p>
      <div className="max-h-72 overflow-y-auto rounded-lg border border-border py-1">
        <PickRow depth={0} label="Documenten" active={target === null} onClick={() => setTarget(null)} />
        {renderLevel(null, 1)}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="w-fit">
          Annuleren
        </Button>
        <Button type="button" onClick={() => onMove(target)} className="w-fit">
          Verplaatsen
        </Button>
      </div>
    </div>
  );
}

function PickRow({ depth, label, active, disabled, onClick }: { depth: number; label: string; active: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{ paddingLeft: 8 + depth * 16 }}
      className={`flex w-full items-center gap-2 py-1.5 pr-3 text-left text-sm disabled:opacity-40 ${active ? "bg-[var(--huis-accent)]/15 font-medium" : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"}`}
    >
      <FolderIcon size={18} open={active} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function Properties({
  item,
  folders,
  documents,
  onClose,
  onSaved,
}: {
  item: Item;
  folders: Folder[];
  documents: DocumentRow[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const location = locationLabel(folders, item);

  let contents = "";
  if (item.kind === "folder") {
    const inside = subtreeIds(folders, [item.id]);
    const files = documents.filter((d) => d.folder_id && inside.has(d.folder_id)).length;
    const subfolders = inside.size - 1;
    contents = `${files === 1 ? "1 bestand" : `${files} bestanden`}, ${subfolders === 1 ? "1 map" : `${subfolders} mappen`}`;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      if (item.kind === "folder") await renameFolder(item.id, String(formData.get("name") ?? ""));
      else await updateDocument(item.id, formData);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {item.kind === "folder" ? <FolderIcon size={40} /> : <FileIcon name={item.name} size={40} />}
        <div className="min-w-0 flex-1">
          <Input label="Naam" name="name" defaultValue={item.name} required />
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-muted">Type</dt>
        <dd>{typeLabel(item)}</dd>
        <dt className="text-muted">Locatie</dt>
        <dd className="break-words">{location}</dd>
        {item.kind === "folder" && (
          <>
            <dt className="text-muted">Inhoud</dt>
            <dd>{contents}</dd>
          </>
        )}
        <dt className="text-muted">Toegevoegd op</dt>
        <dd>{formatDate(item.date)}</dd>
      </dl>
      {item.kind === "file" && (
        <Input label="Notitie (optioneel)" name="note" defaultValue={item.doc.note ?? ""} placeholder="Bv. betaald op 9-9" />
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose} className="w-fit">
          Annuleren
        </Button>
        <Button type="submit" disabled={saving} className="w-fit">
          {saving ? "Bezig…" : "Opslaan"}
        </Button>
      </div>
    </form>
  );
}
