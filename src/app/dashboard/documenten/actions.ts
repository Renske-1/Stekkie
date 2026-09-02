"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addDocument(formData: FormData) {
  const supabase = await createClient();

  const path = String(formData.get("path") ?? "");
  const name = String(formData.get("name") ?? "");
  if (!path || !name) throw new Error("Kies een bestand.");

  const { error } = await supabase.from("documents").insert({ storage_path: path, name });
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/documenten");
}

export async function updateDocument(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("documents")
    .update({ name: String(formData.get("name")) })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/documenten");
  redirect("/dashboard/documenten");
}

export async function deleteDocument(id: string, storagePath: string) {
  const supabase = await createClient();
  await supabase.storage.from("documenten").remove([storagePath]);
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/documenten");
}

export async function getDocumentUrl(path: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("documenten").createSignedUrl(path, 60 * 5);
  return data?.signedUrl ?? null;
}
