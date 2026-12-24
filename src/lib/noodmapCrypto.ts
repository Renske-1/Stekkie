import { UserError } from "@/lib/userError";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Gevoelige velden van de Noodmap (BSN, IBAN, medische gegevens, wensen) staan versleuteld in de database:
// ook wie het databasebestand of een back-up in handen krijgt, kan ze niet lezen zonder de sleutel die alleen
// de server kent (NOODMAP_KEY). AES-256-GCM, met per waarde een eigen willekeurig nummer.

const PREFIX = "enc:v1:";

/** De sleutel uit de omgeving: 32 willekeurige bytes, base64-gecodeerd. Null als die ontbreekt of niet klopt. */
export function noodmapKey(raw: string | undefined = process.env.NOODMAP_KEY): Buffer | null {
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export const isEncrypted = (value: string) => value.startsWith(PREFIX);

export function encryptValue(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `${PREFIX}${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${data.toString("base64url")}`;
}

/** Ontsleutelt een waarde; gooit als de sleutel niet past of de waarde is aangepast. */
export function decryptValue(value: string, key: Buffer): string {
  if (!isEncrypted(value)) return value;
  const [iv, tag, data] = value.slice(PREFIX.length).split(".");
  if (!iv || !tag || !data) throw new UserError("Ongeldige versleutelde waarde.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

/** Versleutelt de gevoelige velden (die iets bevatten); de rest blijft ongewijzigd. */
export function encryptFields(fields: Record<string, string>, secrets: string[], key: Buffer): Record<string, string> {
  const result = { ...fields };
  for (const name of secrets) {
    if (result[name]) result[name] = encryptValue(result[name], key);
  }
  return result;
}

/** Ontsleutelt alle versleutelde velden. Lukt dat niet (sleutel weg of gewijzigd), dan blijft het veld leeg. */
export function decryptFields(fields: Record<string, string>, key: Buffer | null): { fields: Record<string, string>; unreadable: number } {
  const result: Record<string, string> = {};
  let unreadable = 0;
  for (const [name, value] of Object.entries(fields)) {
    if (!isEncrypted(value)) {
      result[name] = value;
      continue;
    }
    try {
      if (!key) throw new UserError("geen sleutel");
      result[name] = decryptValue(value, key);
    } catch {
      unreadable++;
    }
  }
  return { fields: result, unreadable };
}
