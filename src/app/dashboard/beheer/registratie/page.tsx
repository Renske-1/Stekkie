import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getSiteContent } from "@/lib/siteContent";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import SignupsForm from "../SignupsForm";

export const metadata = { title: "Beheer: registratie" };

export default async function BeheerRegistratiePage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const { signupsOpen } = await getSiteContent();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.registratie}
        color="teal"
        title="Registratie"
        subtitle="Houd Stekkie voor jezelf, of laat nieuwe mensen toe."
      />
      <SignupsForm signupsOpen={signupsOpen} />
    </div>
  );
}
