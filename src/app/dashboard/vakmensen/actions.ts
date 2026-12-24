"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function addContractor(formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase.from("contractors").insert({
    name: String(formData.get("name")),
    trade: String(formData.get("trade") ?? "") || null,
    phone: String(formData.get("phone") ?? "") || null,
    email: String(formData.get("email") ?? "") || null,
    note: String(formData.get("note") ?? "") || null,
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/vakmensen");
}

export async function updateContractor(id: string, formData: FormData) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("contractors")
    .update({
      name: String(formData.get("name")),
      trade: String(formData.get("trade") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
      note: String(formData.get("note") ?? "") || null,
    })
    .eq("id", id);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/vakmensen");
}

export async function deleteContractor(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("contractors").delete().eq("id", id);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/vakmensen");
}
