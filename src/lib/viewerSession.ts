import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type ViewerProfile = {
  viewer_id: string;
  owner_id: string;
  name: string;
  relation: string | null;
  username: string;
  chapters: string[];
};

const COLUMNS = "viewer_id, owner_id, name, relation, username, chapters";

/** Het profiel van de ingelogde vertrouwde persoon, of null als dit een ander soort account is. */
export async function getCurrentViewer(): Promise<ViewerProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("noodmap_viewers").select(COLUMNS).eq("viewer_id", user.id).maybeSingle();
  return (data as ViewerProfile | null) ?? null;
}

/** Voor pagina's van vertrouwde personen: stuurt anderen weg. */
export async function requireViewer(): Promise<ViewerProfile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("noodmap_viewers").select(COLUMNS).eq("viewer_id", user.id).maybeSingle();
  if (!data) redirect("/dashboard");
  return data as ViewerProfile;
}
