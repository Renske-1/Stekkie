import { createClient } from "./supabase/server";
import type { NavColor } from "./navigation";

export type FeatureGroup = { title: string; color: NavColor; items: string[] };

export type SiteContent = {
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string | null;
  featureGroups: FeatureGroup[];
  /** Of nieuwe mensen een account mogen maken. Zonder kolom/rij (nog geen migratie) = open, zoals voorheen. */
  signupsOpen: boolean;
};

export const DEFAULT_HERO_TITLE = "Grip op je huis en huishouden";
export const DEFAULT_HERO_SUBTITLE =
  "Van vast budget tot klussen en documenten — alles rond je huis en huishouden overzichtelijk op één plek. Gratis, en alleen zichtbaar voor jou.";
export const DEFAULT_FEATURE_GROUPS: FeatureGroup[] = [
  { title: "Financieel", color: "accent", items: ["Vast budget", "Extra inkomsten", "Kosten", "Schenkingen", "Sparen"] },
  { title: "Huis", color: "teal", items: ["Planning", "Aankopen", "Bouwfoto's", "Documenten", "Inspiratie"] },
];

/** Publiek leesbare landingspagina-inhoud — werkt ook voor uitgelogde bezoekers. */
export async function getSiteContent(): Promise<SiteContent> {
  const supabase = await createClient();
  const { data } = await supabase.from("site_content").select("*").eq("id", "landing").maybeSingle();

  let heroImageUrl: string | null = null;
  if (data?.hero_image_path) {
    const { data: pub } = supabase.storage.from("site-content").getPublicUrl(data.hero_image_path);
    heroImageUrl = pub.publicUrl;
  }

  return {
    heroTitle: data?.hero_title ?? DEFAULT_HERO_TITLE,
    heroSubtitle: data?.hero_subtitle ?? DEFAULT_HERO_SUBTITLE,
    heroImageUrl,
    featureGroups: (data?.feature_groups as FeatureGroup[] | null) ?? DEFAULT_FEATURE_GROUPS,
    signupsOpen: data?.signups_open ?? true,
  };
}
