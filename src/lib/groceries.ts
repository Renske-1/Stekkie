/**
 * Supermarktprijzen uit het open prijzenbestand van Checkjebon (https://github.com/supermarkt/checkjebon), dat vaak
 * wordt bijgewerkt en volgens het project hergebruikt mag worden. Deze module bevat alleen pure functies; het ophalen
 * staat in groceryPrices.ts.
 */

/** Een product zoals het in het prijzenbestand staat: naam, link (uniek per winkel), prijs en inhoud. */
export type GroceryProduct = { name: string; link: string; price: number; size: string };

/** Een ingrediënt van een maaltijd, eventueel met het gekozen product en hoeveel je ervan nodig hebt. */
export type MealItem = { name: string; qty: number; product?: string; link?: string; price?: number; size?: string };

/** De supermarkten in het bestand, met hun sleutel. Aldi staat er (nu) zonder producten in, dus niet in deze lijst. */
export const STORES: { key: string; label: string }[] = [
  { key: "ah", label: "Albert Heijn" },
  { key: "jumbo", label: "Jumbo" },
  { key: "lidl", label: "Lidl" },
  { key: "plus", label: "PLUS" },
  { key: "dirk", label: "Dirk" },
  { key: "hoogvliet", label: "Hoogvliet" },
  { key: "dekamarkt", label: "DekaMarkt" },
  { key: "spar", label: "SPAR" },
  { key: "vomar", label: "Vomar" },
  { key: "poiesz", label: "Poiesz" },
];

export const isStore = (key: unknown): key is string => typeof key === "string" && STORES.some((s) => s.key === key);
export const storeLabel = (key: string | null | undefined) => STORES.find((s) => s.key === key)?.label ?? "";

/** Kleine letters, zonder accenten en leestekens, zodat "Crème fraîche" en "creme fraiche" hetzelfde zijn. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
}

/** Leest de lijst producten van één winkel uit het bestand; rommel wordt overgeslagen. */
export function parseStore(raw: unknown, store: string): GroceryProduct[] {
  if (!Array.isArray(raw)) return [];
  const entry = raw.find((s) => s && typeof s === "object" && (s as { n?: unknown }).n === store) as { d?: unknown } | undefined;
  if (!entry || !Array.isArray(entry.d)) return [];
  const products: GroceryProduct[] = [];
  for (const p of entry.d) {
    if (!p || typeof p !== "object") continue;
    const { n, l, p: price, s } = p as { n?: unknown; l?: unknown; p?: unknown; s?: unknown };
    if (typeof n !== "string" || typeof l !== "string" || typeof price !== "number" || !Number.isFinite(price) || price <= 0) continue;
    products.push({ name: n, link: l, price, size: typeof s === "string" ? s : "" });
  }
  return products;
}

// Woorden die niets over het product zeggen (merknamen van de winkels zelf) en die erop wijzen dat het om iets
// anders gaat dan het ingrediënt zelf ("mix voor gehakt", "spaghetti met ei", "reep melk").
const STORE_BRANDS = new Set(["ah", "jumbo", "jumbo s", "plus", "g woon", "dirk", "1 de beste", "hoogvliet", "deka", "spar", "vomar", "poiesz", "biologisch", "terra"]);
const OTHER_THING = /\b(met|mix|voor|saus|reep|chips|soep|smaak|kruiden|jus|chutney|bollen|broodje|salade|maaltijd|pie|americain|rauwkost|soup|flammkuchen)\b/;

/** De kern van een productnaam: zonder winkelmerk vooraan en zonder inhoud ("500 g", "1 l") achteraan. */
export function productCore(name: string): string {
  let core = normalize(name).replace(/\b\d+([.,]\d+)?\s*(g|gr|gram|kg|ml|cl|l|liter|st|stuks|x)\b.*$/, "").replace(/\bca\b\s*$/, "").trim();
  for (const brand of STORE_BRANDS) {
    if (core.startsWith(`${brand} `)) {
      core = core.slice(brand.length + 1);
      break;
    }
  }
  return core.trim();
}

/**
 * Zoekt producten bij een zoekwoord. Alle woorden moeten erin voorkomen (als begin van een woord). Daarna eerst wat
 * precies het ingrediënt is ("Rijst", "Witte rijst"), dan wat ermee begint, en pas daarna samengestelde producten
 * ("Mix voor gehakt met ui"). Bij gelijke stand de kortste naam, dan de laagste prijs.
 */
export function searchProducts(products: GroceryProduct[], query: string, limit = 8): GroceryProduct[] {
  const words = normalize(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const scored: { product: GroceryProduct; score: number }[] = [];
  for (const product of products) {
    const name = ` ${normalize(product.name)} `;
    if (!words.every((w) => name.includes(` ${w}`))) continue;
    const core = productCore(product.name);
    // Een meervoud telt als hetzelfde woord: "uien" bij "ui", "eieren" bij "ei", "wortels" bij "wortel".
    const same = (word: string, wanted: string) => word === wanted || ["en", "s", "n", "eren"].some((end) => word === wanted + end);
    const coreWords = core.split(" ");
    const last = coreWords.slice(-words.length);
    const first = coreWords.slice(0, words.length);
    const lastMatches = last.length === words.length && last.every((w, i) => same(w, words[i]));
    let score: number;
    if (lastMatches && coreWords.length === words.length) score = 0;
    else if (lastMatches) score = 100;
    else if (first.every((w, i) => same(w, words[i]))) score = 200;
    else if (coreWords.some((w) => same(w, words[0]))) score = 300;
    else score = 400;
    if (OTHER_THING.test(core)) score += 250;
    score += core.length;
    scored.push({ product, score });
  }
  scored.sort((a, b) => a.score - b.score || a.product.price - b.product.price);
  return scored.slice(0, limit).map((s) => s.product);
}

/** Een hoeveelheid in gram, milliliter of stuks. */
export type Amount = { value: number; unit: "g" | "ml" | "st" };

const UNIT_OF: Record<string, Amount["unit"] | undefined> = { g: "g", gr: "g", gram: "g", grm: "g", kg: "g", kilo: "g", ml: "ml", mililiters: "ml", milliliter: "ml", cl: "ml", dl: "ml", l: "ml", liter: "ml", st: "st", stuk: "st", stuks: "st" };
const FACTOR_OF: Record<string, number> = { kg: 1000, kilo: 1000, cl: 10, dl: 100, l: 1000, liter: 1000 };

/** De inhoud van een verpakking: "500 g", "1,5 l", "4 x 125 g", "6 stuks", "per stuk". Onbekend wordt null. */
export function parseSize(text: string): Amount | null {
  const t = text.toLowerCase().replace(/\bca\.?\s*/g, "");
  if (/^\s*per stuk\b/.test(t)) return { value: 1, unit: "st" };
  const m = t.match(/(?:(\d+)\s*x\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilo|gram|grm|gr|g|mililiters|milliliter|ml|cl|dl|liter|l|stuks|stuk|st)\b/);
  if (!m) return null;
  const unit = UNIT_OF[m[3]];
  const value = Number(m[2].replace(",", ".")) * (FACTOR_OF[m[3]] ?? 1) * (m[1] ? Number(m[1]) : 1);
  return unit && value > 0 ? { value, unit } : null;
}

/** De inhoud van een product: uit het veld met de inhoud, en anders uit de naam ("Rundergehakt 300 g"). */
export const productSize = (product: GroceryProduct) => parseSize(product.size) ?? parseSize(product.name);

/**
 * Het product en hoeveel verpakkingen je moet kopen voor een ingrediënt. Stekkie kijkt naar alle verpakkingen van het
 * best passende product (300 g, 500 g, 1 kg) en neemt de goedkoopste manier om genoeg te hebben: vaak de kleinste
 * verpakking die genoeg is. Weet Stekkie niet hoeveel je nodig hebt, dan de goedkoopste verpakking, één keer.
 */
export function pickPack(products: GroceryProduct[], query: string, need: Amount | null): { product: GroceryProduct; qty: number } | undefined {
  const ranked = searchProducts(products, query, 40);
  if (ranked.length === 0) return undefined;
  const core = productCore(ranked[0].name);
  const sameKind = ranked.filter((p) => productCore(p.name) === core);
  let best: { product: GroceryProduct; qty: number; total: number } | undefined;
  for (const product of sameKind) {
    const size = productSize(product);
    const qty = need && size && size.unit === need.unit ? Math.max(1, Math.ceil(need.value / size.value - 0.05)) : 1;
    // Past de inhoud niet bij wat je nodig hebt, dan telt deze verpakking alleen als er niets beters is.
    const fits = !need || (size !== null && size.unit === need.unit);
    const total = product.price * qty + (fits ? 0 : 1000);
    if (qty <= 20 && (!best || total < best.total)) best = { product, qty, total };
  }
  return best ?? { product: ranked[0], qty: 1 };
}

/** Het product dat Stekkie zelf kiest bij een ingrediënt: de beste treffer (bij gelijke stand de goedkoopste). */
export function bestMatch(products: GroceryProduct[], query: string): GroceryProduct | undefined {
  return searchProducts(products, query, 1)[0];
}

/** Leest de ingrediënten van een maaltijd uit wat er is opgeslagen; rommel wordt overgeslagen. */
export function sanitizeItems(raw: unknown): MealItem[] {
  if (!Array.isArray(raw)) return [];
  const items: MealItem[] = [];
  for (const r of raw.slice(0, 40)) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.trim().slice(0, 80) : "";
    if (!name) continue;
    const qty = typeof o.qty === "number" && Number.isFinite(o.qty) ? Math.min(20, Math.max(1, Math.round(o.qty))) : 1;
    const item: MealItem = { name, qty };
    if (typeof o.link === "string" && typeof o.product === "string" && typeof o.price === "number" && Number.isFinite(o.price) && o.price > 0) {
      item.link = o.link.slice(0, 300);
      item.product = o.product.slice(0, 160);
      item.price = Math.round(o.price * 100) / 100;
      item.size = typeof o.size === "string" ? o.size.slice(0, 40) : "";
    }
    items.push(item);
  }
  return items;
}

/**
 * De ingrediënten met de prijzen van nu bij de gekozen supermarkt. Een gekozen product dat in deze supermarkt bestaat
 * krijgt zijn prijs van nu; anders (andere supermarkt gekozen, of nog niets gekozen) zoekt Stekkie zelf het beste product.
 */
export function priceItems(items: MealItem[], products: GroceryProduct[]): MealItem[] {
  if (products.length === 0) return items;
  const byLink = new Map(products.map((p) => [p.link, p]));
  return items.map((item) => {
    const current = (item.link ? byLink.get(item.link) : undefined) ?? bestMatch(products, item.name);
    if (!current) {
      const { name, qty } = item;
      return { name, qty };
    }
    return { ...item, product: current.name, link: current.link, price: current.price, size: current.size };
  });
}

/** Wat een maaltijd kost: de som van prijs keer aantal; ingrediënten zonder product tellen niet mee. */
export const mealCost = (items: MealItem[]) => Math.round(items.reduce((sum, i) => sum + (i.price ?? 0) * i.qty, 0) * 100) / 100;
