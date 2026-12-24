"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { requireParent } from "@/lib/kidSession";
import { sanitizeLayout } from "@/lib/overviewLayout";

/** Bewaart welke blokken je op Overzicht ziet en in welke volgorde. Geldt voor je eigen account. */
export async function saveOverviewLayout(order: string[], hidden: string[]) {
  const userId = await requireParent();
  const supabase = await createClient();
  const { error } = await supabase.from("house_settings").upsert({
    user_id: userId,
    overview_layout: sanitizeLayout({ order, hidden }),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));
  revalidatePath("/dashboard");
}
