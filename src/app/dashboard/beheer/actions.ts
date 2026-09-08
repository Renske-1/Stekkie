"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import type { NavGroupDef, NavLabels, NavOrder } from "@/lib/navigation";

export async function setPageHidden(key: string, hidden: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { data: existing } = await supabase
    .from("house_settings")
    .select("hidden_pages")
    .eq("user_id", user.id)
    .maybeSingle();

  const current = new Set(existing?.hidden_pages ?? []);
  if (hidden) current.add(key);
  else current.delete(key);

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    hidden_pages: [...current],
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}

/**
 * Vervangt de volledige navigatie-indeling in één keer (alle groepen tegelijk) — nodig omdat een
 * enkele sleepactie een link van de ene naar de andere groep kan verplaatsen, wat dus twee groepen
 * tegelijk raakt.
 */
export async function updateNavOrder(navOrder: NavOrder) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    nav_order: navOrder,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}

/** Vervangt de volledige groepenlijst (namen + volgorde) in één keer — zelfde reden als updateNavOrder. */
export async function updateNavGroups(groups: NavGroupDef[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    nav_groups: groups,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}

/** Vervangt de volledige set eigen paginanamen in één keer. */
export async function updateNavLabels(labels: NavLabels) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    nav_labels: labels,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}

export async function setOverviewPhoto(path: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { data: existing } = await supabase
    .from("house_settings")
    .select("overview_photo_path")
    .eq("user_id", user.id)
    .maybeSingle();

  const oldPath = existing?.overview_photo_path;

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    overview_photo_path: path,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  if (oldPath && oldPath !== path) {
    await supabase.storage.from("overzicht").remove([oldPath]);
  }

  revalidatePath("/dashboard");
}

export async function removeOverviewPhoto() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { data: existing } = await supabase
    .from("house_settings")
    .select("overview_photo_path")
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    overview_photo_path: null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  if (existing?.overview_photo_path) {
    await supabase.storage.from("overzicht").remove([existing.overview_photo_path]);
  }

  revalidatePath("/dashboard");
}
