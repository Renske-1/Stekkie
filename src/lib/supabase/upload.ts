"use client";

import { UserError } from "@/lib/userError";
import { createClient } from "./client";
import { friendlyError } from "@/lib/errors";
import { checkUpload } from "@/lib/uploadRules";

/**
 * Maakt een bestandsnaam veilig voor gebruik in een Supabase Storage-pad.
 * Apostroffen, spaties en andere speciale tekens (bv. in "'t Veld Geffen...")
 * worden vervangen — Supabase Storage accepteert die niet in de bestandssleutel.
 */
function sanitizeFileName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  const safeBase = base
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  const safeExt = ext.replace(/[^\w.]+/g, "");
  return (safeBase || "bestand") + safeExt;
}

/**
 * Uploadt een bestand rechtstreeks vanuit de browser naar Supabase Storage.
 * Dit omzeilt de standaard 1MB-limiet van Next.js server actions, die anders
 * elke foto/bonnetje groter dan ~1MB zou laten mislukken.
 */
export async function uploadFile(bucket: string, folder: string, file: File) {
  const refused = checkUpload(file);
  if (refused) throw new UserError(refused);

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  // Willekeurige component erbij i.p.v. alleen Date.now(): bij meerdere foto's tegelijk
  // uploaden (bv. vanuit de iPhone-fotobibliotheek, die vaak identieke bestandsnamen als
  // "image.jpg" teruggeeft) kan anders hetzelfde pad twee keer voorkomen binnen dezelfde
  // milliseconde, wat de upload laat mislukken.
  const { data: ownerId, error: ownerError } = await supabase.rpc("household_owner");
  const folderOwner = !ownerError && ownerId ? (ownerId as string) : user.id;
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${folderOwner}/${folder ? `${folder}/` : ""}${unique}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw new UserError(friendlyError(error));

  return path;
}
