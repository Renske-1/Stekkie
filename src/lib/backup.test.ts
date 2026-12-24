import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BACKUP_TABLES } from "./backup";

// Bewust niet in de back-up: tijdelijk, per apparaat, of een oude tabel die niet meer bestaat of gebruikt wordt.
const NOT_BACKED_UP = [
  "budget_section_template",
  "canteen_wages",
  "error_log",
  "invited_emails",
  "one_time_costs",
  "push_notifications_sent",
  "push_subscriptions",
  "seen_notifications",
  "transactions",
];

describe("back-up", () => {
  it("bevat elke tabel uit het databaseschema", () => {
    const schema = readFileSync("supabase/schema.sql", "utf8");
    const tables = new Set([...schema.matchAll(/^create table if not exists (?:public\.)?([a-z_]+)/gm)].map((m) => m[1]));
    const covered = new Set([...BACKUP_TABLES.map((t) => t.name), ...NOT_BACKED_UP]);
    expect(tables.size).toBeGreaterThan(40);
    expect([...tables].filter((t) => !covered.has(t))).toEqual([]);
  });
});
