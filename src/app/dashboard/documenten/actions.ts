"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdOwnerId } from "@/lib/household";
import { friendlyError } from "@/lib/errors";

export async function addDocument(formData: FormData) {
  const supabase = await createClient();

  const path = String(formData.get("path") ?? "");
  const name = String(formData.get("name") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;
  const folderId = String(formData.get("folder_id") ?? "") || null;
  if (!path || !name) throw new UserError("Kies een bestand.");

  const row: Record<string, unknown> = { storage_path: path, name, note };
  // Alleen meesturen als er een map gekozen is, zodat uploaden bovenin ook werkt zolang de mappen-update nog niet in de database staat.
  if (folderId) row.folder_id = folderId;
  const { error } = await supabase.from("documents").insert(row);
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/documenten");
}

export async function updateDocument(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("documents")
    .update({
      name: String(formData.get("name")),
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/documenten");
}

export async function deleteDocument(id: string, storagePath: string) {
  const supabase = await createClient();
  await supabase.storage.from("documenten").remove([storagePath]);
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/documenten");
}

/**
 * Verplaatst een document naar Bouwfoto's: bestand overzetten naar de andere storage-bucket, een
 * nieuwe rij in photos aanmaken, en de oude document-rij + het oude bestand opruimen.
 */
export async function moveDocumentToFotos(id: string, storagePath: string, name: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { data: file, error: downloadError } = await supabase.storage.from("documenten").download(storagePath);
  if (downloadError || !file) throw new UserError(friendlyError(downloadError ?? { message: "Bestand niet gevonden." }));

  const filename = storagePath.split("/").pop() ?? "bestand";
  const newPath = `${await getHouseholdOwnerId(supabase)}/${filename}`;

  const { error: uploadError } = await supabase.storage
    .from("bouwfotos")
    .upload(newPath, file, { contentType: file.type });
  if (uploadError) throw new UserError(friendlyError(uploadError));

  const { error: insertError } = await supabase
    .from("photos")
    .insert({ storage_path: newPath, caption: name, taken_on: null, folder: null });
  if (insertError) {
    await supabase.storage.from("bouwfotos").remove([newPath]);
    throw new UserError(friendlyError(insertError));
  }

  const { error: deleteError } = await supabase.from("documents").delete().eq("id", id);
  if (deleteError) throw new UserError(friendlyError(deleteError));
  await supabase.storage.from("documenten").remove([storagePath]);

  revalidatePath("/dashboard/documenten");
  revalidatePath("/dashboard/fotos");
}

export async function getDocumentUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrl(path, 60 * 5);
  return data?.signedUrl ?? null;
}

/**
 * Haalt de documenten (incl. ondertekende links) en mappen pas op nadat de toegangscode is bevestigd —
 * bewust een aparte actie i.p.v. server-side in page.tsx, zodat de bestandsnamen/links niet al
 * met de eerste paginalading meekomen als er een code vereist is.
 */
export async function getDocuments() {
  const supabase = await createClient();
  const [{ data }, folderResult] = await Promise.all([
    supabase.from("documents").select("*").order("created_at", { ascending: false }),
    supabase.from("document_folders").select("*").order("name"),
  ]);

  const rows = data ?? [];
  const documents = await Promise.all(
    rows.map(async (d) => ({ ...d, folder_id: (d.folder_id as string | null) ?? null, url: await getDocumentUrl(d.storage_path) })),
  );
  return {
    documents,
    folders: (folderResult.data ?? []) as Folder[],
    // Zolang de mappen-update (stap 75) nog niet in de database staat, werkt de pagina zonder mappen.
    foldersEnabled: !folderResult.error,
  };
}

/** Link die het bestand downloadt i.p.v. opent (onder de echte bestandsnaam). */
export async function getDocumentDownloadUrl(path: string, name: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrl(path, 60 * 5, { download: name });
  return data?.signedUrl ?? null;
}

type Folder = { id: string; parent_id: string | null; name: string; created_at: string; deleted_at?: string | null };

function cleanName(raw: string) {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) throw new UserError("Geef een naam op.");
  if (name.length > 120) throw new UserError("Die naam is te lang (maximaal 120 tekens).");
  if (/[\\/:*?"<>|]/.test(name)) throw new UserError('Een naam mag geen van deze tekens bevatten: \\ / : * ? " < > |');
  return name;
}

async function allFolders(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.from("document_folders").select("*");
  if (error) throw new UserError("Mappen zijn nog niet beschikbaar. Draai eerst de database-update voor Documenten in mappen.");
  return (data ?? []) as Folder[];
}

/** De map zelf plus alle mappen daaronder. */
function descendantsOf(folders: Folder[], ids: string[]) {
  const result = new Set(ids);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) {
      if (f.parent_id && result.has(f.parent_id) && !result.has(f.id)) {
        result.add(f.id);
        grew = true;
      }
    }
  }
  return result;
}

/** Zoals Windows: bestaat de naam al in deze map, dan wordt het "Naam (2)", "Naam (3)", … */
function uniqueName(name: string, taken: string[]) {
  const lower = new Set(taken.map((t) => t.toLowerCase()));
  if (!lower.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) {
    const candidate = `${name} (${i})`;
    if (!lower.has(candidate.toLowerCase())) return candidate;
  }
}

export async function createFolder(name: string, parentId: string | null) {
  const supabase = await createClient();
  const folders = await allFolders(supabase);
  const clean = uniqueName(
    cleanName(name),
    folders.filter((f) => f.parent_id === parentId && !f.deleted_at).map((f) => f.name),
  );
  const { data, error } = await supabase
    .from("document_folders")
    .insert({ name: clean, parent_id: parentId })
    .select("id, parent_id, name, created_at")
    .single();
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/documenten");
  return data as Folder;
}

export async function renameFolder(id: string, name: string) {
  const supabase = await createClient();
  const folders = await allFolders(supabase);
  const folder = folders.find((f) => f.id === id);
  if (!folder) throw new UserError("Deze map bestaat niet meer.");
  const clean = cleanName(name);
  const clash = folders.some((f) => f.id !== id && !f.deleted_at && f.parent_id === folder.parent_id && f.name.toLowerCase() === clean.toLowerCase());
  if (clash) throw new UserError(`Er staat al een map met de naam "${clean}" op deze plek.`);
  const { error } = await supabase.from("document_folders").update({ name: clean }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/documenten");
}

export async function renameDocument(id: string, name: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("documents").update({ name: cleanName(name) }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/documenten");
}

/** Definitief verwijderen (vanuit de prullenbak); een map neemt alles wat erin staat mee. */
export async function deleteItems(documentIds: string[], folderIds: string[]) {
  const supabase = await createClient();

  let allFolderIds = new Set<string>();
  if (folderIds.length > 0) allFolderIds = descendantsOf(await allFolders(supabase), folderIds);

  const docIds = new Set(documentIds);
  const paths: string[] = [];
  if (docIds.size > 0) {
    const { data } = await supabase.from("documents").select("id, storage_path").in("id", [...docIds]);
    for (const d of data ?? []) paths.push(d.storage_path);
  }
  if (allFolderIds.size > 0) {
    const { data } = await supabase.from("documents").select("id, storage_path").in("folder_id", [...allFolderIds]);
    for (const d of data ?? []) {
      if (!docIds.has(d.id)) paths.push(d.storage_path);
      docIds.add(d.id);
    }
  }

  if (docIds.size > 0) {
    const { error } = await supabase.from("documents").delete().in("id", [...docIds]);
    if (error) throw new UserError(friendlyError(error));
    if (paths.length > 0) await supabase.storage.from("documenten").remove(paths);
  }
  if (folderIds.length > 0) {
    const { error } = await supabase.from("document_folders").delete().in("id", folderIds);
    if (error) throw new UserError(friendlyError(error));
  }
  revalidatePath("/dashboard/documenten");
}

/** Verplaatst bestanden en mappen naar een andere map (null = bovenste niveau, "Documenten"). */
export async function moveItems(documentIds: string[], folderIds: string[], targetId: string | null) {
  const supabase = await createClient();

  if (folderIds.length > 0 || targetId) {
    const folders = await allFolders(supabase);
    if (targetId && !folders.some((f) => f.id === targetId)) throw new UserError("De doelmap bestaat niet meer.");
    if (folderIds.length > 0) {
      if (targetId && descendantsOf(folders, folderIds).has(targetId)) {
        throw new UserError("Een map kan niet in zichzelf of in een eigen submap worden gezet.");
      }
      const taken = folders.filter((f) => f.parent_id === targetId && !f.deleted_at && !folderIds.includes(f.id)).map((f) => f.name);
      for (const id of folderIds) {
        const folder = folders.find((f) => f.id === id);
        if (!folder || folder.parent_id === targetId) continue;
        const name = uniqueName(folder.name, taken);
        taken.push(name);
        const { error } = await supabase.from("document_folders").update({ parent_id: targetId, name }).eq("id", id);
        if (error) throw new UserError(friendlyError(error));
      }
    }
  }

  if (documentIds.length > 0) {
    const { error } = await supabase.from("documents").update({ folder_id: targetId }).in("id", documentIds);
    if (error) throw new UserError(friendlyError(error));
  }
  revalidatePath("/dashboard/documenten");
}

const TRASH_COLUMNS_MISSING =
  "De prullenbak werkt pas als de database-update voor de prullenbak is gedraaid (update_2026_12_documenten_prullenbak.sql).";

function trashError(error: { message: string; code?: string }) {
  return error.message.includes("deleted_at") ? TRASH_COLUMNS_MISSING : friendlyError(error);
}

/**
 * Naar de prullenbak: alles krijgt hetzelfde tijdstip in deleted_at. Bij een map gaan alle submappen en bestanden
 * erin mee met datzelfde tijdstip, zodat "Terugzetten" precies die inhoud terugbrengt.
 */
export async function trashItems(documentIds: string[], folderIds: string[]) {
  const supabase = await createClient();
  const now = new Date().toISOString();

  if (folderIds.length > 0) {
    const folders = (await allFolders(supabase)).filter((f) => !f.deleted_at);
    const subtree = [...descendantsOf(folders, folderIds)];
    const { error } = await supabase.from("document_folders").update({ deleted_at: now }).in("id", subtree).is("deleted_at", null);
    if (error) throw new UserError(trashError(error));
    const { error: docError } = await supabase.from("documents").update({ deleted_at: now }).in("folder_id", subtree).is("deleted_at", null);
    if (docError) throw new UserError(trashError(docError));
  }
  if (documentIds.length > 0) {
    const { error } = await supabase.from("documents").update({ deleted_at: now }).in("id", documentIds).is("deleted_at", null);
    if (error) throw new UserError(trashError(error));
  }
  revalidatePath("/dashboard/documenten");
}

/** Terugzetten uit de prullenbak, naar de oorspronkelijke map (of bovenin als die map er niet meer is). */
export async function restoreItems(documentIds: string[], folderIds: string[]) {
  const supabase = await createClient();
  const folders = folderIds.length > 0 || documentIds.length > 0 ? await allFolders(supabase).catch(() => [] as Folder[]) : [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const liveParent = (id: string | null) => (id && byId.has(id) && !byId.get(id)!.deleted_at ? id : null);

  for (const id of folderIds) {
    const folder = byId.get(id);
    if (!folder?.deleted_at) continue;
    const stamp = folder.deleted_at;
    const subtree = [...descendantsOf(folders, [id])].filter((fid) => byId.get(fid)?.deleted_at === stamp);
    const parent = liveParent(folder.parent_id);
    const taken = folders.filter((f) => f.parent_id === parent && !f.deleted_at).map((f) => f.name);
    const name = uniqueName(folder.name, taken);

    const { error } = await supabase.from("document_folders").update({ deleted_at: null, parent_id: parent, name }).eq("id", id);
    if (error) throw new UserError(trashError(error));
    const others = subtree.filter((fid) => fid !== id);
    if (others.length > 0) {
      const { error: subError } = await supabase.from("document_folders").update({ deleted_at: null }).in("id", others);
      if (subError) throw new UserError(trashError(subError));
    }
    const { error: docError } = await supabase
      .from("documents")
      .update({ deleted_at: null })
      .in("folder_id", subtree)
      .eq("deleted_at", stamp);
    if (docError) throw new UserError(trashError(docError));
    // Voor de volgende items in deze ronde telt deze map weer als "niet verwijderd".
    for (const fid of subtree) byId.set(fid, { ...byId.get(fid)!, deleted_at: null });
  }

  if (documentIds.length > 0) {
    const { data } = await supabase.from("documents").select("id, folder_id").in("id", documentIds);
    for (const d of data ?? []) {
      const folderId = liveParent(d.folder_id as string | null);
      const update: Record<string, unknown> = { deleted_at: null };
      if (folderId !== d.folder_id) update.folder_id = folderId;
      const { error } = await supabase.from("documents").update(update).eq("id", d.id);
      if (error) throw new UserError(trashError(error));
    }
  }
  revalidatePath("/dashboard/documenten");
}

/** Prullenbak leegmaken: alles wat erin staat definitief weg, ook de bestanden zelf. */
export async function emptyTrash() {
  const supabase = await createClient();
  const { data: docs, error } = await supabase.from("documents").select("id, storage_path").not("deleted_at", "is", null);
  if (error) throw new UserError(trashError(error));
  if ((docs ?? []).length > 0) {
    const { error: deleteError } = await supabase.from("documents").delete().not("deleted_at", "is", null);
    if (deleteError) throw new UserError(friendlyError(deleteError));
    await supabase.storage.from("documenten").remove(docs!.map((d) => d.storage_path));
  }
  const { error: folderError } = await supabase.from("document_folders").delete().not("deleted_at", "is", null);
  if (folderError) throw new UserError(trashError(folderError));
  revalidatePath("/dashboard/documenten");
}
