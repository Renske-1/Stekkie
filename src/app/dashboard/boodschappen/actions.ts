"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

/** Twee lijstjes in dezelfde tabel: de bouwmarktlijst (verbouwing) en de gewone boodschappenlijst. */
function revalidateLists() {
  revalidatePath("/dashboard/boodschappen");
  revalidatePath("/dashboard/boodschappenlijst");
}

export async function addShoppingItem(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("shopping_items").insert({
    name: String(formData.get("name")),
    note: String(formData.get("note") ?? "") || null,
    list: formData.get("list") === "boodschappen" ? "boodschappen" : "bouwmarkt",
  });

  if (error) throw new UserError(friendlyError(error));

  revalidateLists();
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

  if (error) throw new UserError(friendlyError(error));

  revalidateLists();
}

export async function toggleShoppingItemDone(id: string, done: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("shopping_items").update({ done }).eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidateLists();
}

export async function deleteShoppingItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidateLists();
}
