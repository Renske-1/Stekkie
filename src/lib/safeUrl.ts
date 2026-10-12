/**
 * Maakt van een ingevulde link een veilige http(s)-link, of null. Zonder dit zou een link als
 * "javascript:..." bij een klik code in Stekkie kunnen uitvoeren (ook bij je partner, die jouw
 * inspiratie ziet). Een link zonder "https://" (bv. "www.tiktok.com/...") krijgt dat vooraf.
 */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  const value = (raw ?? "").trim();
  if (!value || /\s/.test(value)) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(value);
  // "localhost:3000" of "www.site.nl:8080" lijkt op een schema; alleen http(s):// geldt als echt schema.
  const candidate = /^https?:\/\//i.test(value) ? value : hasScheme && !/^[^/]*\.[^/]*:\d+/.test(value) ? null : `https://${value}`;
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}
