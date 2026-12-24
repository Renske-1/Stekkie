import { UserError } from "@/lib/userError";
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
  /** "owner" = heeft een partner, "member" = is partner van iemand, "none" = eigen huishouden. */
  householdRole: "none" | "owner" | "member";
  partnerId: string | null;
  partnerEmail: string | null;
};

/** Alle accounts, voor de beheerder. Gebruikt de service-role-sleutel, dus altijd eerst de beheerder-check. */
export async function listAccounts(): Promise<AccountSummary[]> {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await createServiceClient().auth.admin.listUsers({ perPage: 200 });
  if (error) throw new UserError("Kon de accounts niet ophalen.");

  const { data: links } = await createServiceClient().from("household_members").select("member_id, owner_id");
  // Kinderaccounts horen bij hun ouders en worden daar beheerd; ze staan niet in deze lijst.
  const { data: kidRows } = await createServiceClient().from("kid_profiles").select("kid_id");
  const { data: viewerRows } = await createServiceClient().from("noodmap_viewers").select("viewer_id");
  const kidIds = new Set([...(kidRows ?? []).map((k) => k.kid_id as string), ...(viewerRows ?? []).map((v) => v.viewer_id as string)]);
  const emailById = new Map(data.users.map((u) => [u.id, u.email ?? ""]));
  const ownerOfMember = new Map((links ?? []).map((l) => [l.member_id as string, l.owner_id as string]));
  const memberOfOwner = new Map((links ?? []).map((l) => [l.owner_id as string, l.member_id as string]));

  return data.users
    .filter((u) => !kidIds.has(u.id))
    .map((u) => {
      const ownerId = ownerOfMember.get(u.id);
      const memberId = memberOfOwner.get(u.id);
      const partnerId = ownerId ?? memberId ?? null;
      return {
        id: u.id,
        email: u.email ?? "",
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        isYou: u.id === user?.id,
        blocked: Boolean(u.banned_until && new Date(u.banned_until).getTime() > Date.now()),
        householdRole: (ownerId ? "member" : memberId ? "owner" : "none") as AccountSummary["householdRole"],
        partnerId,
        partnerEmail: partnerId ? (emailById.get(partnerId) ?? null) : null,
      };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
