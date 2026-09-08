"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addShoppingItem(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("shopping_items").insert({
    name: String(formData.get("name")),
    note: String(formData.get("note") ?? "") || null,
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/boodschappen");
}

export async function updateShoppingItem(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("shopping_items")
    .update({
      name: String(formData.get("name")),
      note: String(formData.get("note") ?? "") || null,
    })
    .eq("id", id);

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/boodschappen");
}

export async function toggleShoppingItemDone(id: string, done: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("shopping_items").update({ done }).eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/boodschappen");
}

export async function deleteShoppingItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/dashboard/boodschappen");
}
