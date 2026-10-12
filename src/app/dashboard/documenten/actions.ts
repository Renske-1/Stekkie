"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdOwnerId } from "@/lib/household";
import { friendlyError } from "@/lib/errors";

export async function addDocument(formData: FormData) {
  const supabase = await createClient();

  const path = String(formData.get("path") ?? "");
  const name = String(formData.get("name") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!path || !name) throw new Error("Kies een bestand.");

  const { error } = await supabase.from("documents").insert({ storage_path: path, name, note });
  if (error) throw new Error(friendlyError(error));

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

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/documenten");
}

export async function deleteDocument(id: string, storagePath: string) {
  const supabase = await createClient();
  await supabase.storage.from("documenten").remove([storagePath]);
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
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
  if (!user) throw new Error("Niet ingelogd.");

  const { data: file, error: downloadError } = await supabase.storage.from("documenten").download(storagePath);
  if (downloadError || !file) throw new Error(friendlyError(downloadError ?? { message: "Bestand niet gevonden." }));

  const filename = storagePath.split("/").pop() ?? "bestand";
  const newPath = `${await getHouseholdOwnerId(supabase)}/${filename}`;

  const { error: uploadError } = await supabase.storage
    .from("bouwfotos")
    .upload(newPath, file, { contentType: file.type });
  if (uploadError) throw new Error(friendlyError(uploadError));

  const { error: insertError } = await supabase
    .from("photos")
    .insert({ storage_path: newPath, caption: name, taken_on: null, folder: null });
  if (insertError) {
    await supabase.storage.from("bouwfotos").remove([newPath]);
    throw new Error(friendlyError(insertError));
  }

  const { error: deleteError } = await supabase.from("documents").delete().eq("id", id);
  if (deleteError) throw new Error(friendlyError(deleteError));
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
 * Haalt de documenten (incl. ondertekende links) pas op nadat de toegangscode is bevestigd —
 * bewust een aparte actie i.p.v. server-side in page.tsx, zodat de bestandsnamen/links niet al
 * met de eerste paginalading meekomen als er een code vereist is.
 */
export async function getDocuments() {
  const supabase = await createClient();
  const { data } = await supabase.from("documents").select("*").order("created_at", { ascending: false });

  const rows = data ?? [];
  return Promise.all(rows.map(async (d) => ({ ...d, url: await getDocumentUrl(d.storage_path) })));
}
