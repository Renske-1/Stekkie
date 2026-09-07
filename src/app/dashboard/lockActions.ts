"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hashLockCode } from "@/lib/lockCode";

export async function setLockCode(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const code = String(formData.get("code") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (code.length < 4) throw new Error("De code moet minimaal 4 tekens lang zijn.");
  if (code !== confirm) throw new Error("De codes komen niet overeen.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    lock_code_hash: hashLockCode(code, user.id),
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

export async function clearLockCode() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    lock_code_hash: null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

export async function verifyLockCode(code: string): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from("house_settings")
    .select("lock_code_hash")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data?.lock_code_hash) return false;

  return data.lock_code_hash === hashLockCode(code, user.id);
}
