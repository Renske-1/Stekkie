import { UserError } from "@/lib/userError";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type KidProfile = {
  kid_id: string;
  owner_id: string;
  name: string;
  username: string;
  emoji: string;
  color: string;
  allowance_amount: number | null;
  allowance_period: "week" | "maand";
};

export const KID_PROFILE_COLUMNS = "kid_id, owner_id, name, username, emoji, color, allowance_amount, allowance_period";

/** Het kindprofiel van de ingelogde gebruiker, of null als dit een gewoon (ouder)account is. */
export async function getCurrentKid(): Promise<KidProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("kid_profiles").select(KID_PROFILE_COLUMNS).eq("kid_id", user.id).maybeSingle();
  return (data as KidProfile | null) ?? null;
}

/** Voor pagina's van het kind: stuurt anderen weg (ouders naar hun dashboard, bezoekers naar inloggen). */
export async function requireKid(): Promise<KidProfile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("kid_profiles").select(KID_PROFILE_COLUMNS).eq("kid_id", user.id).maybeSingle();
  if (!data) redirect("/dashboard");
  return data as KidProfile;
}

/** Voor acties van ouders: ingelogd en geen kindaccount of vertrouwd persoon. Geeft het id van de ingelogde ouder terug. */
export async function requireParent(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const [{ data: kid }, { data: viewer }] = await Promise.all([
    supabase.from("kid_profiles").select("kid_id").eq("kid_id", user.id).maybeSingle(),
    supabase.from("noodmap_viewers").select("viewer_id").eq("viewer_id", user.id).maybeSingle(),
  ]);
  if (kid || viewer) throw new UserError("Geen toegang.");
  return user.id;
}
