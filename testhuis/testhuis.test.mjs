import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTesthuis, TEST_USERS } from "./server.mjs";
import { vulVoorbeeld } from "./voorbeeld.mjs";

let huis;
const login = async ({ email, password }) => {
  const client = createClient(huis.env.NEXT_PUBLIC_SUPABASE_URL, huis.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
};

beforeAll(async () => {
  huis = await startTesthuis();
  await vulVoorbeeld(huis.db);
}, 60_000);
afterAll(() => huis?.stop());

describe("testhuis", () => {
  it("weigert een fout wachtwoord", async () => {
    await expect(login({ email: TEST_USERS.test.email, password: "fout" })).rejects.toThrow();
  });

  it("slaat op, leest terug, wijzigt en verwijdert", async () => {
    const db = await login(TEST_USERS.test);
    const { data: section } = await db.from("budget_sections").select("id").eq("label", "Vervoer").single();
    const { data: item, error } = await db.from("budget_items").insert({ section_id: section.id, name: "Fiets, 'nieuw'", amount: 12.5, frequency: "maand", months: [1, 4] }).select("id, months").single();
    expect(error).toBeNull();
    expect(item.months).toEqual([1, 4]);
    await db.from("budget_items").update({ amount: 15 }).eq("id", item.id);
    expect((await db.from("budget_items").select("amount").eq("id", item.id).maybeSingle()).data.amount).toBe(15);
    await db.from("budget_items").delete().eq("id", item.id);
    expect((await db.from("budget_items").select("id").eq("id", item.id).maybeSingle()).data).toBeNull();
  });

  it("houdt huishoudens uit elkaar, in elke tabel", async () => {
    const own = await login(TEST_USERS.test);
    const other = await login(TEST_USERS.buren);
    const { data: sections } = await own.from("budget_sections").select("id");
    expect((await other.from("budget_sections").select("id").in("id", sections.map((s) => s.id))).data).toEqual([]);
    await other.from("budget_sections").delete().in("id", sections.map((s) => s.id));
    expect((await own.from("budget_sections").select("id")).data).toHaveLength(sections.length);
    const { error } = await other.from("budget_items").insert({ user_id: TEST_USERS.test.id, section_id: sections[0].id, name: "x", amount: 1, frequency: "maand" });
    expect(error?.code).toBe("42501");
  });

  it("zet een back-up terug: wat weg is, en met vinkje ook wat is gewijzigd", async () => {
    const db = await login(TEST_USERS.test);
    const admin = createClient(huis.env.NEXT_PUBLIC_SUPABASE_URL, huis.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const owner = TEST_USERS.test.id;
    const { data: section } = await db.from("budget_sections").select("*").eq("label", "Persoonlijk").single();
    const { data: items } = await db.from("budget_items").select("*").eq("section_id", section.id);
    const cost = { date: "2026-12-01", category: "Persoonlijk", amount: 5, item_id: items[0].id };
    const { data: costs } = await db.from("unexpected_costs").insert(cost).select("*");
    const restore = (tables, overwrite = false, client = admin) => client.rpc("restore_rows", { p_owner: owner, p_tables: tables, p_overwrite: overwrite });
    const all = [{ table: "budget_sections", rows: [section] }, { table: "budget_items", rows: items }];

    await db.from("budget_sections").delete().eq("id", section.id);
    await db.from("unexpected_costs").delete().eq("id", costs[0].id);

    // Zonder de post erbij vervalt de verwijzing; een post zonder zijn subpost kan niet terug.
    expect((await restore([{ table: "budget_items", rows: items }, { table: "unexpected_costs", rows: costs }])).data).toBe(1);
    expect((await db.from("unexpected_costs").select("item_id").eq("id", costs[0].id).single()).data.item_id).toBeNull();

    expect((await restore(all)).data).toBe(1 + items.length);
    expect((await db.from("budget_items").select("*").eq("section_id", section.id)).data).toEqual(expect.arrayContaining(items));

    await db.from("budget_items").update({ amount: 999 }).eq("id", items[0].id);
    expect((await restore(all)).data).toBe(0);
    await restore(all, true);
    expect((await db.from("budget_items").select("amount").eq("id", items[0].id).single()).data.amount).toBe(items[0].amount);

    // Gaat er halverwege iets mis, dan verandert er niets.
    await db.from("budget_sections").delete().eq("id", section.id);
    expect((await restore([...all, { table: "house_settings", rows: [{ user_id: owner }] }])).error).not.toBeNull();
    expect((await db.from("budget_sections").select("id").eq("id", section.id)).data).toEqual([]);

    // Alleen de server mag dit, en nooit voor rijen van een ander.
    expect((await restore(all, true, db)).error?.code).toBe("42501");
    expect((await restore([{ table: "budget_sections", rows: [{ ...section, user_id: TEST_USERS.buren.id }] }])).data).toBe(0);
    expect((await restore(all)).error).toBeNull();
  });

  it("laat zonder inloggen niets zien", async () => {
    const anon = createClient(huis.env.NEXT_PUBLIC_SUPABASE_URL, huis.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    expect((await anon.from("budget_items").select("id")).data).toEqual([]);
  });
});
