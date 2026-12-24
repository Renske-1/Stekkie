"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { requireParent } from "@/lib/kidSession";
import { MODULES, hiddenAfterChoice } from "@/lib/modules";

/** Bewaart welke onderdelen je wilt gebruiken en of je een verbouwing of verhuizing hebt. Geldt voor je eigen menu. */
export async function saveModules(selected: string[], renovation: boolean) {
  const userId = await requireParent();
  const known = new Set(MODULES.map((m) => m.key));
  const chosen = (Array.isArray(selected) ? selected : []).filter((k) => known.has(k));

  const supabase = await createClient();
  const { data: existing } = await supabase.from("house_settings").select("hidden_pages").eq("user_id", userId).maybeSingle();

  const { error } = await supabase.from("house_settings").upsert({
    user_id: userId,
    hidden_pages: hiddenAfterChoice(existing?.hidden_pages as string[] | null, chosen),
    renovation_mode: Boolean(renovation),
    modules_chosen: true,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}
