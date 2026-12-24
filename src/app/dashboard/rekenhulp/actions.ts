"use server";

import { UserError } from "@/lib/userError";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { sanitizeProfile } from "@/lib/rekenhulpProfile";

/** Bewaart het huishouden van "Wat is normaal?"; wat niet klopt wordt rechtgezet in plaats van opgeslagen. */
export async function saveRekenhulpProfile(raw: unknown) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { error } = await supabase.from("household_settings").upsert({
    owner_id: await getHouseholdOwnerId(supabase),
    rekenhulp: sanitizeProfile(raw),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));
}
