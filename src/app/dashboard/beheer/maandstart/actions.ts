"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { requireParent } from "@/lib/kidSession";
import { clampStartDay, MAX_START_DAY } from "@/lib/period";

/** Bewaart de dag waarop de maand van het huishouden begint. Geldt voor jullie allebei. */
export async function setMonthStartDay(day: number) {
  await requireParent();
  if (!Number.isInteger(day) || clampStartDay(day) !== day) throw new UserError(`Kies een dag van 1 tot en met ${MAX_START_DAY}.`);

  const supabase = await createClient();
  const { error } = await supabase.from("household_settings").upsert({
    owner_id: await getHouseholdOwnerId(supabase),
    month_start_day: day,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}
