export type BackupFileContent = {
  createdAt?: unknown;
  users?: unknown;
  tables?: unknown;
};

export type TableCheck = { table: string; inBackup: number | null; now: number | null; status: "ok" | "ontbreekt" | "meer-dan-nu" };

export type BackupReport = {
  readable: boolean;
  createdAt: string | null;
  ageDays: number | null;
  users: number;
  tables: TableCheck[];
  missing: string[];
  rowsInBackup: number;
  /** Alles aanwezig en leesbaar. */
  ok: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Controleert of een back-up leesbaar en compleet is: de bestandsstructuur klopt, alle verwachte tabellen staan erin
 * en het aantal rijen is niet onverklaarbaar anders dan wat er nu in de database staat. Zet niets terug.
 */
export function checkBackup(content: unknown, expectedTables: string[], liveCounts: Record<string, number | null>, now: Date): BackupReport {
  const empty: BackupReport = { readable: false, createdAt: null, ageDays: null, users: 0, tables: [], missing: [...expectedTables], rowsInBackup: 0, ok: false };
  if (!isRecord(content) || !isRecord(content.tables)) return empty;

  const createdAt = typeof content.createdAt === "string" && !Number.isNaN(Date.parse(content.createdAt)) ? content.createdAt : null;
  const ageDays = createdAt ? Math.floor((now.getTime() - Date.parse(createdAt)) / 86_400_000) : null;
  const users = Array.isArray(content.users) ? content.users.length : 0;

  const tables: TableCheck[] = expectedTables.map((table) => {
    const rows = (content.tables as Record<string, unknown>)[table];
    const live = liveCounts[table] ?? null;
    if (!Array.isArray(rows)) return { table, inBackup: null, now: live, status: "ontbreekt" };
    return { table, inBackup: rows.length, now: live, status: live !== null && rows.length > live ? "meer-dan-nu" : "ok" };
  });

  const missing = tables.filter((t) => t.status === "ontbreekt").map((t) => t.table);
  const rowsInBackup = tables.reduce((sum, t) => sum + (t.inBackup ?? 0), 0);
  return { readable: true, createdAt, ageDays, users, tables, missing, rowsInBackup, ok: missing.length === 0 && createdAt !== null && users > 0 };
}
