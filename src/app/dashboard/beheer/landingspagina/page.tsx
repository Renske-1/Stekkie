import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getSiteContent } from "@/lib/siteContent";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import LandingContentForm from "../LandingContentForm";

export const metadata = { title: "Beheer: landingspagina" };

export default async function BeheerLandingspaginaPage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const content = await getSiteContent();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.landingspagina}
        color="accent"
        title="Landingspagina"
        subtitle="De inhoud van de openbare pagina die bezoekers zien vóórdat ze inloggen."
      />
      <LandingContentForm content={content} />
    </div>
  );
}
