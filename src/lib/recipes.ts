/**
 * Recepten: inlezen van een receptpagina (de gegevens die receptensites voor andere apps in hun pagina zetten,
 * schema.org/Recipe), allergieën herkennen en een week voorstellen. Alleen pure functies; ophalen staat in recipeFetch.ts.
 */
import { normalize, parseSize, pickPack, type Amount, type GroceryProduct, type MealItem } from "./groceries";

export type Recipe = { id: string; name: string; url: string | null; servings: number | null; ingredients: string[]; labels: string[] };
export type ImportedRecipe = Omit<Recipe, "id" | "url">;

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const text = (v: unknown) => (typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim() : "");

function isRecipe(node: unknown): node is Record<string, unknown> {
  if (!node || typeof node !== "object") return false;
  return asArray((node as Record<string, unknown>)["@type"]).some((t) => t === "Recipe");
}

/** Zoekt het recept in de JSON-LD-blokken van een pagina (ook als het in een @graph of lijst zit). */
export function findRecipe(html: string): ImportedRecipe | null {
  const blocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const block of blocks) {
    const json = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch {
      continue;
    }
    const queue: unknown[] = [data];
    while (queue.length > 0) {
      const node = queue.shift();
      if (Array.isArray(node)) {
        queue.push(...node);
        continue;
      }
      if (!node || typeof node !== "object") continue;
      if (isRecipe(node)) return toRecipe(node);
      const graph = (node as Record<string, unknown>)["@graph"];
      if (graph) queue.push(graph);
    }
  }
  return null;
}

function toRecipe(node: Record<string, unknown>): ImportedRecipe | null {
  const name = text(node.name).slice(0, 120);
  const ingredients = asArray(node.recipeIngredient ?? node.ingredients)
    .map(text)
    .filter(Boolean)
    .slice(0, 40)
    .map((line) => line.slice(0, 160));
  if (!name || ingredients.length === 0) return null;

  const yieldText = asArray(node.recipeYield).map((y) => (typeof y === "number" ? String(y) : text(y))).join(" ");
  const servingsMatch = yieldText.match(/\d+/);
  const servings = servingsMatch ? Math.min(50, Number(servingsMatch[0])) || null : null;

  const labels = [...asArray(node.recipeCategory), ...asArray(node.recipeCuisine), ...asArray(node.keywords).flatMap((k) => text(k).split(","))]
    .map((l) => text(l).toLowerCase())
    .filter((l) => l && l.length <= 30);
  return { name, servings, ingredients, labels: cleanLabels(labels) };
}

/** Labels: kleine letters, zonder dubbele, hooguit 12. */
export function cleanLabels(labels: string[]): string[] {
  return [...new Set(labels.map((l) => l.trim().toLowerCase()).filter((l) => l && l.length <= 30))].slice(0, 12);
}

/** Splitst een tekst op komma's of regels in losse woorden (voor labels, wensen en allergieën). */
export const splitList = (value: string) => cleanLabels(value.split(/[,;\n]+/));

const UNITS =
  /^(\d+([.,/]\d+)?|½|¼|¾|een|twee|drie|vier|paar|snuf(je)?|scheut(je)?|halve?|stuks?|st|g|gr|gram|kg|kilo|ml|cl|dl|l|liter|el|tl|eetlepels?|theelepels?|kopjes?|blik(ken|je)?|pak(ken|je)?|zak(ken|je)?|potjes?|pot|bos(je)?|teentjes?|tenen|takjes?|plakjes?|plakken|stengels?|bekers?|bakjes?|flesjes?|blaadjes?|handje|handvol|middelgrote?|grote?|kleine?|ca\.?|circa|x)$/;

/** Het ingrediënt zelf uit een regel als "500 g rundergehakt (mager)" of "2 el olijfolie": "rundergehakt", "olijfolie". */
export function ingredientName(line: string): string {
  const cleaned = line
    .replace(/\([^)]*\)/g, " ")
    .split(/,| - | – /)[0]
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(" ");
  while (words.length > 1 && UNITS.test(words[0].toLowerCase().replace(/[.:]$/, ""))) words.shift();
  return words.join(" ").replace(/^(van de|van|de|het)\s+/i, "").slice(0, 80) || line.slice(0, 80);
}

/** Woorden die bij een allergie horen. Een eigen woord ("koriander") wordt letterlijk gezocht. */
const ALLERGY_WORDS: Record<string, string[]> = {
  noten: ["noot", "noten", "walnoot", "hazelnoot", "amandel", "cashew", "pecan", "pistache", "macadamia", "paranoot"],
  pinda: ["pinda", "pindakaas", "satesaus", "saté", "sate"],
  gluten: ["bloem", "tarwe", "pasta", "spaghetti", "macaroni", "penne", "brood", "paneermeel", "couscous", "bulgur", "noedels", "tortilla", "wrap", "bladerdeeg"],
  lactose: ["melk", "room", "kookroom", "slagroom", "boter", "kaas", "yoghurt", "kwark", "crème fraîche", "creme fraiche", "mascarpone", "mozzarella", "parmezaan"],
  zuivel: ["melk", "room", "boter", "kaas", "yoghurt", "kwark", "crème fraîche", "creme fraiche", "mascarpone", "mozzarella", "parmezaan"],
  ei: ["ei", "eieren", "eidooier", "mayonaise"],
  vis: ["vis", "zalm", "tonijn", "kabeljauw", "pangasius", "makreel", "haring", "ansjovis", "vissaus"],
  schaaldieren: ["garnaal", "garnalen", "kreeft", "krab", "scampi", "gamba"],
  schelpdieren: ["mossel", "mosselen", "oester", "inktvis"],
  soja: ["soja", "sojasaus", "tofu", "tempeh", "edamame"],
  selderij: ["selderij", "bleekselderij", "knolselderij"],
  mosterd: ["mosterd"],
  sesam: ["sesam", "tahin", "tahini"],
};

/** Welke allergieën in een recept zitten (op grond van de ingrediënten). */
export function allergiesIn(ingredients: string[], allergies: string[]): string[] {
  const lines = ingredients.map((l) => ` ${normalize(l)} `);
  return allergies.filter((allergy) => {
    const words = (ALLERGY_WORDS[normalize(allergy)] ?? [allergy]).map(normalize);
    return words.some((w) => lines.some((line) => line.includes(` ${w} `) || (w.length >= 5 && line.includes(` ${w}`))));
  });
}

/**
 * Kiest recepten voor de lege dagen van een week: zonder allergieën, liefst met een van je wensen, niet twee keer
 * hetzelfde, en zo dat het totaal binnen het budget blijft (lukt dat niet, dan de goedkoopste die nog over zijn).
 * `random` is er om te kunnen testen.
 */
export function planWeek(
  recipes: { recipe: Recipe; cost: number }[],
  slots: number,
  options: { allergies: string[]; wishes: string[]; budgetLeft: number | null; random?: () => number },
): Recipe[] {
  const random = options.random ?? Math.random;
  const wishes = options.wishes.map(normalize);
  const safe = recipes.filter((r) => allergiesIn(r.recipe.ingredients, options.allergies).length === 0);
  const wished = (r: Recipe) => wishes.length === 0 || r.labels.some((l) => wishes.includes(normalize(l)));
  // Eerst wat bij je wensen past, in willekeurige volgorde; daarna de rest.
  const shuffle = <T,>(list: T[]) => list.map((v) => ({ v, k: random() })).sort((a, b) => a.k - b.k).map((x) => x.v);
  const pool = [...shuffle(safe.filter((r) => wished(r.recipe))), ...shuffle(safe.filter((r) => !wished(r.recipe)))];

  const chosen: Recipe[] = [];
  let left = options.budgetLeft;
  while (chosen.length < slots && pool.length > 0) {
    const perMeal = left === null ? Infinity : left / (slots - chosen.length);
    let index = pool.findIndex((r) => r.cost <= perMeal);
    if (index === -1) index = pool.reduce((best, r, i) => (r.cost < pool[best].cost ? i : best), 0);
    const [pick] = pool.splice(index, 1);
    chosen.push(pick.recipe);
    if (left !== null) left -= pick.cost;
  }
  return chosen;
}

/** Wat bijna iedereen in huis heeft; dat komt niet in de boodschappen en telt niet mee in de prijs. */
const PANTRY = new Set(["zout", "peper", "zwarte peper", "peper en zout", "zout en peper", "water", "olie", "olijfolie", "zonnebloemolie", "bakolie", "kraanwater"]);

/** De ingrediënten van een recept als namen om te kopen (zonder hoeveelheden en zonder zout, peper en olie). */
export function shoppingNames(ingredients: string[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const line of ingredients) {
    const name = ingredientName(line);
    const key = normalize(name);
    if (!key || PANTRY.has(key) || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

/** Leest een opgeslagen recept; rommel wordt overgeslagen. */
export function sanitizeRecipe(row: Record<string, unknown>): Recipe | null {
  if (typeof row.id !== "string" || typeof row.name !== "string") return null;
  const ingredients = Array.isArray(row.ingredients) ? row.ingredients.filter((i): i is string => typeof i === "string").slice(0, 40) : [];
  return {
    id: row.id,
    name: row.name,
    url: typeof row.url === "string" ? row.url : null,
    servings: typeof row.servings === "number" ? row.servings : null,
    ingredients,
    labels: Array.isArray(row.labels) ? cleanLabels(row.labels.filter((l): l is string => typeof l === "string")) : [],
  };
}

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NUMBER = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*[½¼¾⅓⅔])?|\d+\s+\d+\/\d+|\d+\/\d+|[½¼¾⅓⅔])`;
const LEADING_AMOUNT = new RegExp(String.raw`^(${NUMBER})(\s*(?:-|–|tot)\s*(${NUMBER}))?(?=\s|[a-zA-Z]|$)`);

function readNumber(value: string): number {
  const v = value.trim();
  const mixed = v.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = v.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const withChar = v.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])$/);
  if (withChar) return Number((withChar[1] ?? "0").replace(",", ".")) + FRACTIONS[withChar[2]];
  return Number(v.replace(",", "."));
}

/** Een hoeveelheid netjes: grote getallen afgerond op 5 (gram, ml), kleine op een kwart (½, ¼, ¾). */
export function formatAmount(value: number): string {
  if (value >= 50) return String(Math.round(value / 5) * 5);
  if (value >= 10) return String(Math.round(value));
  const quarters = Math.max(1, Math.round(value * 4));
  const whole = Math.floor(quarters / 4);
  const rest = ["", "¼", "½", "¾"][quarters % 4];
  return whole === 0 ? rest : `${whole}${rest}`;
}

/**
 * Rekent een ingrediëntregel om voor een ander aantal personen: "500 g gehakt" voor 4 wordt "250 g gehakt" voor 2.
 * Regels zonder getal vooraan ("snufje zout", "peper") blijven zoals ze zijn.
 */
export function scaleIngredient(line: string, factor: number): string {
  if (!Number.isFinite(factor) || factor <= 0 || Math.abs(factor - 1) < 0.001) return line;
  const match = line.match(LEADING_AMOUNT);
  if (!match) return line;
  const from = readNumber(match[1]);
  if (!Number.isFinite(from) || from <= 0) return line;
  let amount = formatAmount(from * factor);
  if (match[3]) {
    const to = readNumber(match[3]);
    if (Number.isFinite(to) && to > 0) amount += `-${formatAmount(to * factor)}`;
  }
  return amount + line.slice(match[0].length);
}

/** Met hoeveel je een recept vermenigvuldigt voor dit aantal personen (1 als een van beide onbekend is). */
export const peopleFactor = (servings: number | null, people: number | null) => (servings && people ? people / servings : 1);

const PACK_WORDS = /^(blik(ken|je)?|pak(ken|je)?|zak(ken|je)?|potjes?|pot|bos(je)?|bakjes?|flesjes?|netje|kroppen|krop)$/;

/**
 * Hoeveel je van een ingrediënt nodig hebt, uit een (omgerekende) regel: "250 g gehakt" is 250 g, "2 uien" is 2
 * stuks, "2 blikken tomaten" is 2 verpakkingen. Eetlepels, snufjes en regels zonder getal: onbekend.
 */
export function neededAmount(line: string): { amount: Amount | null; packs: number | null } {
  const match = line.match(LEADING_AMOUNT);
  if (!match) return { amount: null, packs: null };
  const value = readNumber(match[3] ?? match[1]);
  if (!Number.isFinite(value) || value <= 0) return { amount: null, packs: null };
  const next = line.slice(match[0].length).trim().split(/\s+/)[0]?.toLowerCase().replace(/[.:]$/, "") ?? "";
  if (PACK_WORDS.test(next)) return { amount: null, packs: Math.ceil(value) };
  const sized = parseSize(`${value} ${next}`);
  if (sized) return { amount: sized, packs: null };
  if (UNITS.test(next)) return { amount: null, packs: null }; // el, tl, snufje, teentjes, ...
  return { amount: { value, unit: "st" }, packs: null };
}

/**
 * Wat je moet kopen voor een recept, voor het gekozen aantal personen, met de prijzen van de gekozen supermarkt:
 * per ingrediënt de verpakking die genoeg is voor het minste geld, en hoe vaak.
 */
export function recipeItems(ingredients: string[], factor: number, products: GroceryProduct[]): MealItem[] {
  const seen = new Set<string>();
  const items: MealItem[] = [];
  for (const line of ingredients) {
    const name = ingredientName(line);
    const key = normalize(name);
    if (!key || PANTRY.has(key) || seen.has(key)) continue;
    seen.add(key);
    const { amount, packs } = neededAmount(scaleIngredient(line, factor));
    const pick = products.length > 0 ? pickPack(products, name, amount) : undefined;
    const qty = Math.min(20, packs ?? pick?.qty ?? 1);
    items.push(pick ? { name, qty, product: pick.product.name, link: pick.product.link, price: pick.product.price, size: pick.product.size } : { name, qty });
  }
  return items;
}
