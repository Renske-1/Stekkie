import { UserError } from "@/lib/userError";
import { createServiceClient } from "./supabase/service";
import { checkBackup, type BackupReport } from "./backupCheck";
import { fetchAll } from "./fetchAll";
import { compareRows, RESTORE_PARTS, type RestorePartPreview, type Row } from "./restore";

export const BACKUP_BUCKET = "backups";
export const KEEP_BACKUPS = 12;

type TableDef = { name: string; orderBy: string };

// Alle tabellen met gebruikersgegevens. Push-abonnementen en uitnodigingen laten we weg: die zijn
// apparaat- of tijdelijk en zijn na een herstel zo opnieuw aan te maken.
export const BACKUP_TABLES: TableDef[] = [
  { name: "budget_sections", orderBy: "id" },
  { name: "budget_items", orderBy: "id" },
  { name: "reserve_pots", orderBy: "id" },
  { name: "reserve_entries", orderBy: "id" },
  { name: "build_costs", orderBy: "id" },
  { name: "unexpected_costs", orderBy: "id" },
  { name: "extra_income", orderBy: "id" },
  { name: "gifts", orderBy: "id" },
  { name: "savings_goals", orderBy: "id" },
  { name: "savings_buckets", orderBy: "id" },
  { name: "savings_bucket_entries", orderBy: "id" },
  { name: "household_split", orderBy: "user_id" },
  { name: "shared_expenses", orderBy: "id" },
  { name: "purchases", orderBy: "id" },
  { name: "planning_tasks", orderBy: "id" },
  { name: "maintenance_tasks", orderBy: "id" },
  { name: "shopping_items", orderBy: "id" },
  { name: "contractors", orderBy: "id" },
  { name: "document_folders", orderBy: "id" },
  { name: "documents", orderBy: "id" },
  { name: "photos", orderBy: "id" },
  { name: "inspirations", orderBy: "id" },
  { name: "calendar_events", orderBy: "id" },
  { name: "calendar_feeds", orderBy: "id" },
  { name: "noodmap_items", orderBy: "id" },
  { name: "noodmap_viewers", orderBy: "viewer_id" },
  { name: "kid_profiles", orderBy: "kid_id" },
  { name: "kid_transactions", orderBy: "id" },
  { name: "kid_goals", orderBy: "id" },
  { name: "kid_goal_deposits", orderBy: "id" },
  { name: "kid_subscriptions", orderBy: "id" },
  { name: "kid_birthdays", orderBy: "id" },
  { name: "kid_events", orderBy: "id" },
  { name: "bank_transactions", orderBy: "id" },
  { name: "bank_rules", orderBy: "id" },
  { name: "house_settings", orderBy: "user_id" },
  { name: "household_settings", orderBy: "owner_id" },
  { name: "household_members", orderBy: "member_id" },
  { name: "site_content", orderBy: "id" },
  { name: "contracts", orderBy: "id" },
  { name: "household_tasks", orderBy: "id" },
  { name: "meal_plan", orderBy: "id" },
  { name: "recipes", orderBy: "id" },
  { name: "birthdays", orderBy: "id" },
  { name: "meter_readings", orderBy: "id" },
  { name: "vehicles", orderBy: "id" },
  { name: "vehicle_maintenance", orderBy: "id" },
];

type Admin = ReturnType<typeof createServiceClient>;

async function ensureBucket(admin: Admin) {
  const { data } = await admin.storage.getBucket(BACKUP_BUCKET);
  if (!data) {
    const { error } = await admin.storage.createBucket(BACKUP_BUCKET, { public: false });
    if (error) throw new Error(`Back-upmap aanmaken mislukt: ${error.message}`);
  }
}

async function fetchAllRows(admin: Admin, table: TableDef) {
  const pageSize = 1000;
  const rows: unknown[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await admin
      .from(table.name)
      .select("*")
      .order(table.orderBy)
      .range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

export type BackupFile = { name: string; createdAt: string; bytes: number };

export async function listBackups(): Promise<BackupFile[]> {
  const admin = createServiceClient();
  await ensureBucket(admin);
  const { data } = await admin.storage
    .from(BACKUP_BUCKET)
    .list("", { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  return (data ?? [])
    .filter((f) => f.name.startsWith("backup-"))
    .map((f) => ({
      name: f.name,
      createdAt: f.created_at ?? "",
      bytes: Number((f.metadata as { size?: number } | null)?.size ?? 0),
    }));
}

async function pruneBackups(admin: Admin) {
  const old = (await listBackups()).slice(KEEP_BACKUPS).map((f) => f.name);
  if (old.length > 0) await admin.storage.from(BACKUP_BUCKET).remove(old);
}

/** Maakt een volledige back-up van alle gegevens (niet van de foto's/documenten zelf) en bewaart de laatste 12. */
export async function createBackup({ prune = true } = {}) {
  const admin = createServiceClient();
  await ensureBucket(admin);

  const tables: Record<string, unknown[]> = {};
  const errors: string[] = [];
  for (const table of BACKUP_TABLES) {
    try {
      tables[table.name] = await fetchAllRows(admin, table);
    } catch (err) {
      errors.push(`${table.name}: ${err instanceof Error ? err.message : "onbekende fout"}`);
    }
  }
  if (Object.keys(tables).length === 0) throw new UserError("Back-up mislukt: geen enkele tabel kon worden gelezen.");

  const { data: userData } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const users = (userData?.users ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at,
  }));

  const createdAt = new Date().toISOString();
  const body = JSON.stringify({ createdAt, users, tables, errors }, null, 2);
  const name = `backup-${createdAt.slice(0, 19).replace(/[:T]/g, "-")}.json`;

  const { error } = await admin.storage
    .from(BACKUP_BUCKET)
    .upload(name, new Blob([body], { type: "application/json" }), { contentType: "application/json" });
  if (error) throw new Error(`Back-up opslaan mislukt: ${error.message}`);

  if (prune) await pruneBackups(admin);

  const rows = Object.values(tables).reduce((sum, list) => sum + list.length, 0);
  return { name, bytes: body.length, rows, errors };
}

async function readBackup(admin: Admin, name: string): Promise<unknown> {
  if (!/^backup-[\d-]+\.json$/.test(name)) throw new UserError("Ongeldige back-up.");
  const { data: file, error } = await admin.storage.from(BACKUP_BUCKET).download(name);
  if (error || !file) throw new UserError("De back-up kon niet worden opgehaald.");
  try {
    return JSON.parse(await file.text());
  } catch {
    return null;
  }
}

/**
 * Haalt een back-up op en controleert of hij leesbaar en compleet is, naast wat er nu in de database staat.
 * Zet niets terug; het laat alleen zien dat een herstel mogelijk zou zijn.
 */
export async function verifyBackup(name: string): Promise<BackupReport> {
  const admin = createServiceClient();
  const content = await readBackup(admin, name);

  const liveCounts: Record<string, number | null> = {};
  await Promise.all(
    BACKUP_TABLES.map(async (table) => {
      const { count, error: countError } = await admin.from(table.name).select("*", { count: "exact", head: true });
      liveCounts[table.name] = countError ? null : (count ?? 0);
    }),
  );

  return checkBackup(content, BACKUP_TABLES.map((t) => t.name), liveCounts, new Date());
}

/** Vergelijkt een back-up met wat dit huishouden nu heeft, per onderdeel. */
async function compareBackup(admin: Admin, name: string, ownerId: string) {
  const content = (await readBackup(admin, name)) as { tables?: Record<string, unknown> } | null;
  const tables = content?.tables;
  if (!tables) throw new UserError("Deze back-up kon niet worden gelezen.");
  return Promise.all(
    RESTORE_PARTS.map(async (part) => ({
      key: part.key as string,
      label: part.label as string,
      tables: await Promise.all(
        part.tables.map(async (table) => {
          if (!Array.isArray(tables[table]) || tables[table].length === 0) return { table, missing: [], changed: [] };
          const live = await fetchAll<Row>((a, b) => admin.from(table).select("*").eq("user_id", ownerId).order("id").range(a, b));
          if (live.error) throw new Error(`Vergelijken met ${table} mislukt: ${live.error.message}`);
          return { table, ...compareRows(tables[table], live.data, ownerId) };
        }),
      ),
    })),
  );
}

export async function previewRestore(name: string, ownerId: string): Promise<RestorePartPreview[]> {
  const parts = await compareBackup(createServiceClient(), name, ownerId);
  return parts.map(({ key, label, tables }) => ({
    key,
    label,
    missing: tables.reduce((sum, t) => sum + t.missing.length, 0),
    changed: tables.reduce((sum, t) => sum + t.changed.length, 0),
  }));
}

/**
 * Zet de gekozen onderdelen van één huishouden terug. Maakt eerst een nieuwe back-up, zodat ook dit weer terug te
 * draaien is. Er wordt nooit iets verwijderd, en het lukt helemaal of helemaal niet (zie restore_rows in schema.sql).
 */
export async function restoreBackup(name: string, ownerId: string, keys: string[], overwrite: boolean): Promise<number> {
  const admin = createServiceClient();
  const parts = (await compareBackup(admin, name, ownerId)).filter((p) => keys.includes(p.key));
  const tables = parts.flatMap((p) => p.tables.map((t) => ({ table: t.table, rows: overwrite ? [...t.missing, ...t.changed] : t.missing }))).filter((t) => t.rows.length > 0);
  if (tables.length === 0) throw new UserError("Er is niets om terug te zetten.");

  const safety = await createBackup({ prune: false });
  if (safety.errors.length > 0) throw new UserError("Er kon vooraf geen volledige back-up worden gemaakt, dus er is niets teruggezet. Is stap 85 al uitgevoerd in Supabase?");

  const { data, error } = await admin.rpc("restore_rows", { p_owner: ownerId, p_tables: tables, p_overwrite: overwrite });
  if (error?.code === "PGRST202") throw new UserError("Terugzetten werkt pas als stap 85 in Supabase is uitgevoerd.");
  if (error) throw new Error(`Back-up terugzetten mislukt: ${error.message}`);
  return Number(data);
}

export async function getBackupDownloadUrl(name: string) {
  if (!/^backup-[\d-]+\.json$/.test(name)) throw new UserError("Ongeldige back-up.");
  const { data, error } = await createServiceClient()
    .storage.from(BACKUP_BUCKET)
    .createSignedUrl(name, 120, { download: true });
  if (error || !data) throw new UserError("Download niet beschikbaar.");
  return data.signedUrl;
}
