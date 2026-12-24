import { UserError } from "@/lib/userError";
import { STORES, parseStore, type GroceryProduct } from "./groceries";

const SOURCE = "https://raw.githubusercontent.com/supermarkt/checkjebon/main/data/supermarkets.json";
const MAX_AGE = 6 * 60 * 60 * 1000;

// Het bestand is ongeveer 10 MB, te groot voor de cache van Next. Daarom per serverinstantie in het geheugen,
// hooguit zes uur oud, en alleen de supermarkten die Stekkie kent.
let cache: { loadedAt: number; stores: Map<string, GroceryProduct[]> } | null = null;
let loading: Promise<Map<string, GroceryProduct[]>> | null = null;

async function load(): Promise<Map<string, GroceryProduct[]>> {
  if (cache && Date.now() - cache.loadedAt < MAX_AGE) return cache.stores;
  loading ??= fetch(SOURCE, { cache: "no-store", signal: AbortSignal.timeout(20_000) })
    .then(async (res) => {
      if (!res.ok) throw new UserError(`Prijzen konden niet worden opgehaald (${res.status}).`);
      const raw: unknown = await res.json();
      const stores = new Map(STORES.map((s) => [s.key, parseStore(raw, s.key)]));
      cache = { loadedAt: Date.now(), stores };
      return stores;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** De producten van één supermarkt met hun prijs van nu. Lukt ophalen niet, dan wat er nog bekend is (of niets). */
export async function getStoreProducts(store: string): Promise<GroceryProduct[]> {
  try {
    return (await load()).get(store) ?? [];
  } catch {
    return cache?.stores.get(store) ?? [];
  }
}
