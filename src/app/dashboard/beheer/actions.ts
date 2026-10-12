"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { isAdmin } from "@/lib/admin";
import type { NavGroupDef, NavLabels, NavOrder } from "@/lib/navigation";
import type { FeatureGroup } from "@/lib/siteContent";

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

export async function updateSiteContent(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const supabase = await createClient();

  const heroTitle = String(formData.get("hero_title") ?? "").trim();
  const heroSubtitle = String(formData.get("hero_subtitle") ?? "").trim();
  const featureGroups: FeatureGroup[] = JSON.parse(String(formData.get("feature_groups") ?? "[]"));

  if (!heroTitle || !heroSubtitle) throw new Error("Titel en tekst mogen niet leeg zijn.");

  const { error } = await supabase
    .from("site_content")
    .update({
      hero_title: heroTitle,
      hero_subtitle: heroSubtitle,
      feature_groups: featureGroups,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "landing");

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/");
}

export async function setHeroImage(path: string) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("site_content")
    .select("hero_image_path")
    .eq("id", "landing")
    .maybeSingle();
  const oldPath = existing?.hero_image_path;

  const { error } = await supabase
    .from("site_content")
    .update({ hero_image_path: path, updated_at: new Date().toISOString() })
    .eq("id", "landing");

  if (error) throw new Error(friendlyError(error));

  if (oldPath && oldPath !== path) {
    await supabase.storage.from("site-content").remove([oldPath]);
  }

  revalidatePath("/");
}

export async function removeHeroImage() {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("site_content")
    .select("hero_image_path")
    .eq("id", "landing")
    .maybeSingle();

  const { error } = await supabase
    .from("site_content")
    .update({ hero_image_path: null, updated_at: new Date().toISOString() })
    .eq("id", "landing");

  if (error) throw new Error(friendlyError(error));

  if (existing?.hero_image_path) {
    await supabase.storage.from("site-content").remove([existing.hero_image_path]);
  }

  revalidatePath("/");
}

export async function setSignupsOpen(open: boolean) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const supabase = await createClient();

  const { error } = await supabase
    .from("site_content")
    .update({ signups_open: open, updated_at: new Date().toISOString() })
    .eq("id", "landing");
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/");
  revalidatePath("/login");
  revalidatePath("/signup");
}

export async function addInvite(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Vul een geldig e-mailadres in.");

  const supabase = await createClient();
  const { error } = await supabase.from("invited_emails").insert({ email });
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/beheer/registratie");
}

export async function removeInvite(email: string) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const supabase = await createClient();
  const { error } = await supabase.from("invited_emails").delete().eq("email", email);
  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/beheer/registratie");
}

export async function changePassword(formData: FormData) {
  const currentPassword = String(formData.get("current_password") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) throw new Error("Wachtwoord moet minimaal 8 tekens lang zijn.");
  if (password !== confirmPassword) throw new Error("Wachtwoorden komen niet overeen.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) throw new Error("Niet ingelogd.");

  // Zonder dit kan iedereen die even achter een ingelogd apparaat zit het wachtwoord wijzigen
  // en zo het account overnemen.
  const { error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (verifyError) throw new Error("Je huidige wachtwoord klopt niet.");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(friendlyError(error));
}

export async function setRenovationMode(enabled: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    renovation_mode: enabled,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard", "layout");
}
