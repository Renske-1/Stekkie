import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { getSiteContent } from "@/lib/siteContent";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import SignupsForm from "../SignupsForm";
import InvitesForm from "../InvitesForm";

export const metadata = { title: "Beheer: registratie" };

export default async function BeheerRegistratiePage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const { signupsOpen } = await getSiteContent();
  const supabase = await createClient();
  const { data: invites } = await supabase
    .from("invited_emails")
    .select("email, invited_at")
    .order("invited_at", { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.registratie}
        color="teal"
        title="Registratie"
        subtitle="Houd Stekkie voor jezelf, of laat nieuwe mensen toe."
      />
      <SignupsForm signupsOpen={signupsOpen} />
      <InvitesForm invites={invites ?? []} />
    </div>
  );
}
