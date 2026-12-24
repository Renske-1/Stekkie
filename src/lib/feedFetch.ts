import { UserError } from "@/lib/userError";
import { normalizeFeedUrl } from "./externalCalendar";

const TIMEOUT_MS = 6000;
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 3;

/**
 * Haalt een agenda-bestand (.ics) op. Elk adres, ook na een doorverwijzing, moet van een bekende aanbieder zijn;
 * zo kan de server niet gebruikt worden om andere adressen aan te roepen. Het resultaat blijft 15 minuten bewaard.
 */
export async function fetchFeedText(url: string): Promise<string> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const checked = normalizeFeedUrl(current);
    if (!checked.ok) throw new UserError(checked.reason);

    const response = await fetch(checked.url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "Stekkie/1.0 (agenda-abonnement)" },
      next: { revalidate: 900 },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new UserError("De agenda verwees door naar een onbekend adres.");
      current = new URL(location, checked.url).toString();
      continue;
    }
    if (!response.ok) throw new UserError(`De agenda gaf een foutmelding (${response.status}).`);

    const text = await response.text();
    if (text.length > MAX_BYTES) throw new UserError("Deze agenda is te groot om te tonen.");
    if (!text.includes("BEGIN:VCALENDAR")) throw new UserError("Dit is geen agenda-link.");
    return text;
  }
  throw new UserError("De agenda verwees te vaak door.");
}
