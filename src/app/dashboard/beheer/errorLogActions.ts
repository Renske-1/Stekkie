"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { friendlyError } from "@/lib/errors";

export async function clearErrorLog() {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  const supabase = await createClient();
  const { error } = await supabase.from("error_log").delete().not("id", "is", null);
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard/beheer/foutmeldingen");
}
