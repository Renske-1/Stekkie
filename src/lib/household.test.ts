import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getHouseholdOwnerId, resolveHouseholdOwner } from "./household";

function userClient(rpc: { data: unknown; error: unknown }, user: { id: string } | null) {
  return {
    rpc: async () => rpc,
    auth: { getUser: async () => ({ data: { user } }) },
  } as unknown as SupabaseClient;
}

function adminClient(row: { owner_id: string } | null) {
  return {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row }) }) }) }),
  } as unknown as SupabaseClient;
}

describe("getHouseholdOwnerId", () => {
  it("geeft de eigenaar terug die de database bepaalt", async () => {
    expect(await getHouseholdOwnerId(userClient({ data: "owner-1", error: null }, { id: "me" }))).toBe("owner-1");
  });

  it("valt terug op het eigen account als de functie ontbreekt", async () => {
    expect(await getHouseholdOwnerId(userClient({ data: null, error: { message: "bestaat niet" } }, { id: "me" }))).toBe("me");
  });

  it("weigert zonder ingelogde gebruiker", async () => {
    await expect(getHouseholdOwnerId(userClient({ data: null, error: { message: "x" } }, null))).rejects.toThrow("Niet ingelogd");
  });
});

describe("resolveHouseholdOwner", () => {
  it("gebruikt de eigenaar van een partner", async () => {
    expect(await resolveHouseholdOwner(adminClient({ owner_id: "owner-1" }), "partner")).toBe("owner-1");
  });

  it("gebruikt jezelf als je geen partner van iemand bent", async () => {
    expect(await resolveHouseholdOwner(adminClient(null), "me")).toBe("me");
  });
});
