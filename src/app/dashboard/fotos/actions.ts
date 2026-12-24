"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdOwnerId } from "@/lib/household";
import { friendlyError } from "@/lib/errors";

export async function addPhoto(formData: FormData) {
  const supabase = await createClient();

  const paths = formData.getAll("paths").map(String).filter(Boolean);
  const caption = String(formData.get("caption") ?? "") || null;
  const takenOn = String(formData.get("taken_on") ?? "") || null;
  const folder = String(formData.get("folder") ?? "").trim() || null;

  if (paths.length === 0) throw new UserError("Geen bestand geüpload.");

  const { error } = await supabase
    .from("photos")
    .insert(paths.map((storage_path) => ({ storage_path, caption, taken_on: takenOn, folder })));
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/fotos");
}

export async function updatePhoto(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("photos")
    .update({
      caption: String(formData.get("caption") ?? "") || null,
      taken_on: String(formData.get("taken_on") ?? "") || null,
      folder: String(formData.get("folder") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/fotos");
}

export async function deletePhoto(id: string, storagePath: string) {
  const supabase = await createClient();
  await supabase.storage.from("bouwfotos").remove([storagePath]);
  const { error } = await supabase.from("photos").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/fotos");
}

/**
 * Verplaatst een bouwfoto/pdf naar Documenten: bestand overzetten naar de andere storage-bucket,
 * een nieuwe rij in documents aanmaken, en de oude foto-rij + het oude bestand opruimen.
 */
export async function movePhotoToDocuments(id: string, storagePath: string, caption: string | null) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { data: file, error: downloadError } = await supabase.storage.from("bouwfotos").download(storagePath);
  if (downloadError || !file) throw new UserError(friendlyError(downloadError ?? { message: "Bestand niet gevonden." }));

  const filename = storagePath.split("/").pop() ?? "bestand";
  const newPath = `${await getHouseholdOwnerId(supabase)}/${filename}`;

  const { error: uploadError } = await supabase.storage
    .from("documenten")
    .upload(newPath, file, { contentType: file.type });
  if (uploadError) throw new UserError(friendlyError(uploadError));

  const { error: insertError } = await supabase
    .from("documents")
    .insert({ storage_path: newPath, name: caption || filename });
  if (insertError) {
    await supabase.storage.from("documenten").remove([newPath]);
    throw new UserError(friendlyError(insertError));
  }

  const { error: deleteError } = await supabase.from("photos").delete().eq("id", id);
  if (deleteError) throw new UserError(friendlyError(deleteError));
  await supabase.storage.from("bouwfotos").remove([storagePath]);

  revalidatePath("/dashboard/fotos");
  revalidatePath("/dashboard/documenten");
}

export async function getPhotoUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("bouwfotos").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
