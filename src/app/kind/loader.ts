import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { loadKidData } from "@/lib/kidData";
import { requireKid } from "@/lib/kidSession";
import { KID_COLOR_CLASSES, kidColor } from "@/lib/kids";

/** Alles wat een kindpagina nodig heeft: het kind, zijn gegevens (via RLS alleen de eigen) en kleuren. */
export async function loadKidPage() {
  const kid = await requireKid();
  const supabase = await createClient();
  const data = await loadKidData(supabase, [kid.kid_id]);
  const color = kidColor(kid.color);
  return { kid, supabase, data, today: todayISO(), color, colors: KID_COLOR_CLASSES[color] };
}
