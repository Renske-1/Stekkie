import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptFields, noodmapKey } from "./noodmapCrypto";

export type NoodmapItem = {
  id: string;
  chapter: string;
  block: string;
  position: number;
  /** Ontsleutelde waarden (alleen als `decrypt` is gevraagd), anders de opgeslagen waarden. */
  fields: Record<string, string>;
  /** Aantal velden dat niet te ontsleutelen was (sleutel ontbreekt of is gewijzigd). */
  unreadable: number;
  updated_at: string;
};

/**
 * Haalt de ingevulde onderdelen van de Noodmap op. Wat je te zien krijgt bepaalt de database: een ouder of
 * partner ziet alles van het huishouden, een vertrouwd persoon alleen de hoofdstukken die voor hem of haar zijn
 * aangevinkt. Met `decrypt: false` blijft alles zoals opgeslagen (genoeg om te weten of iets is ingevuld).
 */
export async function loadNoodmapItems(
  supabase: SupabaseClient,
  options: { chapters?: string[]; decrypt?: boolean } = {},
): Promise<NoodmapItem[]> {
  let query = supabase
    .from("noodmap_items")
    .select("id, chapter, block, position, fields, updated_at")
    .order("position")
    .order("created_at")
    .limit(2000);
  if (options.chapters) query = query.in("chapter", options.chapters);

  const { data } = await query;
  const key = options.decrypt ? noodmapKey() : null;

  return (data ?? []).map((row) => {
    const raw = (row.fields ?? {}) as Record<string, string>;
    if (!options.decrypt) return { ...row, fields: raw, unreadable: 0 } as NoodmapItem;
    const { fields, unreadable } = decryptFields(raw, key);
    return { ...row, fields, unreadable } as NoodmapItem;
  });
}
