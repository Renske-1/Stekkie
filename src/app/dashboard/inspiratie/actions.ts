"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function addInspiration(formData: FormData) {
  const supabase = await createClient();

  const url = String(formData.get("url") ?? "").trim();
  if (!url) throw new Error("Vul een link in.");

  const { error } = await supabase.from("inspirations").insert({
    url,
    platform: String(formData.get("platform") ?? "anders"),
    category: String(formData.get("category") ?? "").trim() || null,
    note: String(formData.get("note") ?? "").trim() || null,
    image_path: String(formData.get("image_path") ?? "") || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/inspiratie");
}

export async function updateInspiration(id: string, formData: FormData) {
  const supabase = await createClient();

  const url = String(formData.get("url") ?? "").trim();
  if (!url) throw new Error("Vul een link in.");

  const { error } = await supabase
    .from("inspirations")
    .update({
      url,
      platform: String(formData.get("platform") ?? "anders"),
      category: String(formData.get("category") ?? "").trim() || null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/inspiratie");
  redirect("/dashboard/inspiratie");
}

export async function deleteInspiration(id: string, imagePath: string | null) {
  const supabase = await createClient();
  if (imagePath) await supabase.storage.from("inspiratie").remove([imagePath]);
  const { error } = await supabase.from("inspirations").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/inspiratie");
}

export async function getInspirationImageUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("inspiratie").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
