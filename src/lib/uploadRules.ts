/** Grootste bestand dat je kunt uploaden (foto, document, bonnetje). */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/**
 * Bestandstypen die nooit nodig zijn voor foto's, documenten of bonnetjes, maar wel schade kunnen doen als iemand ze
 * opent: programma's, scripts en webpagina's.
 */
const BLOCKED_EXTENSIONS = new Set([
  "exe", "msi", "bat", "cmd", "com", "scr", "ps1", "vbs", "js", "mjs", "jar", "sh", "app", "dmg", "apk",
  "html", "htm", "xhtml", "svg", "php", "dll", "lnk", "reg", "hta",
]);

/** Geeft een nette foutmelding als het bestand niet mag, anders null. */
export function checkUpload(file: { name: string; size: number }): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return `Dit bestand is te groot (${Math.round(file.size / 1024 / 1024)} MB). Het maximum is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`;
  }
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  if (file.name.includes(".") && BLOCKED_EXTENSIONS.has(extension)) {
    return `Bestanden van het type .${extension} kunnen niet worden geüpload.`;
  }
  return null;
}
