import { UserError } from "@/lib/userError";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { findRecipe, type ImportedRecipe } from "./recipes";

const TIMEOUT_MS = 8000;
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 3;

/** Of een IP-adres van het open internet is (geen eigen netwerk, localhost of cloud-binnenkant). */
export function isPublicIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("fc") || v.startsWith("fd")) return false;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPublicIp(mapped[1]) : true;
  }
  return false;
}

async function checkUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new UserError("Dit is geen geldige link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new UserError("De link moet met https:// beginnen.");
  if (url.username || url.password || (url.port && url.port !== "443" && url.port !== "80")) throw new UserError("Deze link wordt niet ondersteund.");
  const addresses = await lookup(url.hostname, { all: true }).catch(() => []);
  if (addresses.length === 0 || !addresses.every((a) => isPublicIp(a.address))) throw new UserError("Deze website kan niet worden bereikt.");
  return url;
}

/**
 * Haalt een receptpagina op en leest het recept eruit. Elk adres, ook na een doorverwijzing, moet een gewone website
 * op internet zijn; zo kan de server niet gebruikt worden om adressen binnen een netwerk aan te roepen.
 */
export async function fetchRecipe(link: string): Promise<{ url: string; recipe: ImportedRecipe }> {
  let current = link;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await checkUrl(current);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Stekkie/1.0; recept toevoegen)", Accept: "text/html" },
      cache: "no-store",
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new UserError("De website verwees door naar een onbekend adres.");
      current = new URL(location, url).toString();
      continue;
    }
    if (response.status === 401 || response.status === 403 || response.status === 429) {
      throw new UserError("Deze website laat Stekkie het recept niet ophalen. Vul het recept hieronder zelf in: kopieer de ingrediënten van de site.");
    }
    if (!response.ok) throw new UserError(`De website gaf een foutmelding (${response.status}). Vul het recept hieronder zelf in.`);
    const html = await response.text();
    if (html.length > MAX_BYTES) throw new UserError("Deze pagina is te groot.");
    const recipe = findRecipe(html);
    if (!recipe) throw new UserError("Op deze pagina staat geen recept dat Stekkie kan lezen. Vul het recept hieronder zelf in.");
    return { url: url.toString(), recipe };
  }
  throw new UserError("De website verwees te vaak door.");
}
