"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";

export async function updateMoveInDate(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const value = String(formData.get("move_in_date") ?? "");

  const { error } = await supabase
    .from("household_settings")
    .upsert({
      owner_id: await getHouseholdOwnerId(supabase),
      move_in_date: value || null,
      updated_at: new Date().toISOString(),
    });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard");
}

export async function dismissWelcome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { error } = await supabase
    .from("house_settings")
    .upsert({ user_id: user.id, welcome_dismissed: true, updated_at: new Date().toISOString() });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard");
}

export async function getOverviewPhotoUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("overzicht").createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}
