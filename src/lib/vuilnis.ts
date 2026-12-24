import { UserError } from "@/lib/userError";
const AFVALSTOFFENDIENST_BASE = "https://afvalstoffendienst.nl";

// Het belletje (in elke pagina-layout) wacht op deze koppeling; zonder time-out zou een trage
// externe site elke pagina van de app vertragen.
const FETCH_TIMEOUT_MS = 4000;

/** Bekende afvalstroom-id's bij de Afvalstoffendienst ('s-Hertogenbosch, Heusden, Oisterwijk, Vught, Bernheze). */
const AFVALSTROOM_LABELS: Record<number, string> = {
  1: "PMD (plastic, metaal, drinkpakken)",
  2: "Restafval",
  4: "GFT (groente, fruit, tuinafval)",
  7: "Papier en karton",
};

export type VuilnisAdres = { bagid: string; huisletter: string; toevoeging: string; description: string };
export type VuilnisOphaling = { afvalstroomId: number; label: string; datum: string };

/** Zoekt adressen bij de Afvalstoffendienst op postcode + huisnummer (huisletter/toevoeging optioneel). */
export async function zoekVuilnisAdressen(postcode: string, huisnummer: string): Promise<VuilnisAdres[]> {
  const res = await fetch(
    `${AFVALSTOFFENDIENST_BASE}/adressen/${encodeURIComponent(postcode)}:${encodeURIComponent(huisnummer)}`,
    { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
  );
  if (!res.ok) throw new UserError("Kon het adres niet ophalen bij de Afvalstoffendienst.");
  const data = (await res.json()) as VuilnisAdres[];
  if (!Array.isArray(data)) throw new UserError("Onverwacht antwoord van de Afvalstoffendienst.");
  return data;
}

/** Haalt de eerstvolgende ophaaldatum per afvalstroom op voor een adres (BAG-id), gesorteerd op datum. */
export async function fetchVuilnisOphaaldata(bagid: string): Promise<VuilnisOphaling[]> {
  const res = await fetch(`${AFVALSTOFFENDIENST_BASE}/rest/adressen/${encodeURIComponent(bagid)}/ophaaldata`, {
    next: { revalidate: 60 * 60 * 6 },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new UserError("Kon de afvalkalender niet ophalen.");
  const data = (await res.json()) as { afvalstroom_id: number; ophaaldatum: string | null }[];
  if (!Array.isArray(data)) throw new UserError("Onverwacht antwoord van de Afvalstoffendienst.");

  return data
    .filter((d): d is { afvalstroom_id: number; ophaaldatum: string } => Boolean(d.ophaaldatum))
    .map((d) => ({
      afvalstroomId: d.afvalstroom_id,
      label: AFVALSTROOM_LABELS[d.afvalstroom_id] ?? `Afvalstroom ${d.afvalstroom_id}`,
      datum: d.ophaaldatum,
    }))
    .sort((a, b) => a.datum.localeCompare(b.datum));
}
