"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { requireParent } from "@/lib/kidSession";
import { REMINDER_GROUPS, sanitizeMuted } from "@/lib/reminderPrefs";

/** Bewaart welke soorten meldingen aan staan; de rest staat uit. Geldt voor het belletje én voor pushmeldingen, voor het hele huishouden. */
export async function setEnabledReminders(enabled: string[]) {
  await requireParent();
  const on = new Set(sanitizeMuted(enabled));
  const muted = REMINDER_GROUPS.map((g) => g.key).filter((key) => !on.has(key));

  const supabase = await createClient();
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: await getHouseholdOwnerId(supabase),
    muted_reminders: muted,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}
