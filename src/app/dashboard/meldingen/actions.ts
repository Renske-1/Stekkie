"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export async function markNotificationSeen(reminderId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { error } = await supabase
    .from("seen_notifications")
    .upsert({ user_id: user.id, reminder_id: reminderId });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/meldingen");
  revalidatePath("/dashboard", "layout");
}

export async function markNotificationUnseen(reminderId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { error } = await supabase
    .from("seen_notifications")
    .delete()
    .eq("user_id", user.id)
    .eq("reminder_id", reminderId);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/meldingen");
  revalidatePath("/dashboard", "layout");
}
