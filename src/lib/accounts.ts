import { createClient } from "./supabase/server";
import { createServiceClient } from "./supabase/service";
import { isAdmin } from "./admin";

export type AccountSummary = {
  id: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  isYou: boolean;
  blocked: boolean;
};

/** Alle accounts, voor de beheerder. Gebruikt de service-role-sleutel, dus altijd eerst de beheerder-check. */
export async function listAccounts(): Promise<AccountSummary[]> {
  if (!(await isAdmin())) throw new Error("Geen toegang.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await createServiceClient().auth.admin.listUsers({ perPage: 200 });
  if (error) throw new Error("Kon de accounts niet ophalen.");

  return data.users
    .map((u) => ({
      id: u.id,
      email: u.email ?? "",
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at ?? null,
      isYou: u.id === user?.id,
      blocked: Boolean(u.banned_until && new Date(u.banned_until).getTime() > Date.now()),
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
