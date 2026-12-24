"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { safeHttpUrl } from "@/lib/safeUrl";

export async function addInspiration(formData: FormData) {
  const supabase = await createClient();

  const url = safeHttpUrl(String(formData.get("url") ?? ""));
  if (!url) throw new UserError("Vul een geldige link in, bijvoorbeeld https://www.tiktok.com/...");

  const { error } = await supabase.from("inspirations").insert({
    url,
    platform: String(formData.get("platform") ?? "anders"),
    category: String(formData.get("category") ?? "").trim() || null,
    note: String(formData.get("note") ?? "").trim() || null,
    image_path: String(formData.get("image_path") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/inspiratie");
}

export async function updateInspiration(id: string, formData: FormData) {
  const supabase = await createClient();

  const url = safeHttpUrl(String(formData.get("url") ?? ""));
  if (!url) throw new UserError("Vul een geldige link in, bijvoorbeeld https://www.tiktok.com/...");

  const { error } = await supabase
    .from("inspirations")
    .update({
      url,
      platform: String(formData.get("platform") ?? "anders"),
      category: String(formData.get("category") ?? "").trim() || null,
      note: String(formData.get("note") ?? "").trim() || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/inspiratie");
}

export async function deleteInspiration(id: string, imagePath: string | null) {
  const supabase = await createClient();
  if (imagePath) await supabase.storage.from("inspiratie").remove([imagePath]);
  const { error } = await supabase.from("inspirations").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/inspiratie");
}

export async function getInspirationImageUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("inspiratie").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
