import { isStaleActionError } from "./clientErrors";
import { userErrorText } from "./userError";
import { createServiceClient } from "./supabase/service";

const MAX_MESSAGE = 500;
const DEDUPE_MINUTES = 10;

export function describeError(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  const digest =
    typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  return { message: message.slice(0, MAX_MESSAGE), digest };
}

/**
 * Een UserError is een nette melding voor de gebruiker ("Vul een geldig e-mailadres in") en hoort niet in de foutlog.
 * Een pagina die nog open stond bij een update ook niet. Alles wat een server-actie verder gooit, is onverwacht.
 */
export function shouldLogRequestError(err: unknown, routeType: string) {
  if (routeType !== "action") return true;
  return userErrorText(err) === null && !isStaleActionError(err);
}

type Entry = { source: "server" | "client"; path?: string | null; message: string; digest?: string | null };

/** Schrijft een fout naar de foutlog. Mag nooit zelf een fout veroorzaken of de aanvraag vertragen/breken. */
export async function logError(entry: Entry) {
  // Lokaal ontwikkelen deelt dezelfde database; dat zou de log vervuilen.
  if (process.env.NODE_ENV !== "production") return;
  try {
    const admin = createServiceClient();
    const message = entry.message.slice(0, MAX_MESSAGE);
    const path = entry.path?.slice(0, 200) ?? null;

    const since = new Date(Date.now() - DEDUPE_MINUTES * 60 * 1000).toISOString();
    let query = admin.from("error_log").select("id").eq("message", message).gte("created_at", since).limit(1);
    query = path ? query.eq("path", path) : query.is("path", null);
    const { data: recent } = await query;
    if (recent && recent.length > 0) return;

    // Tegen een vloed van unieke meldingen (bv. misbruik van de meld-actie): hooguit 50 per 10 minuten.
    const { count } = await admin.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", since);
    if ((count ?? 0) >= 50) return;

    await admin.from("error_log").insert({ source: entry.source, path, message, digest: entry.digest ?? null });
  } catch {
    // Genegeerd: de foutlog zelf mag nooit de oorzaak van een nieuwe fout zijn.
  }
}
