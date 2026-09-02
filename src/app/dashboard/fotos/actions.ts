"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addPhoto(formData: FormData) {
  const supabase = await createClient();

  const paths = formData.getAll("paths").map(String).filter(Boolean);
  const caption = String(formData.get("caption") ?? "") || null;
  const takenOn = String(formData.get("taken_on") ?? "") || null;
  const folder = String(formData.get("folder") ?? "").trim() || null;

  if (paths.length === 0) throw new Error("Geen bestand geüpload.");

  const { error } = await supabase
    .from("photos")
    .insert(paths.map((storage_path) => ({ storage_path, caption, taken_on: takenOn, folder })));
  if (error) throw new Error(error.message);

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

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/fotos");
  redirect("/dashboard/fotos");
}

export async function deletePhoto(id: string, storagePath: string) {
  const supabase = await createClient();
  await supabase.storage.from("bouwfotos").remove([storagePath]);
  const { error } = await supabase.from("photos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/fotos");
}

export async function getPhotoUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("bouwfotos").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
