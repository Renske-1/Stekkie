import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import TwoFactorPanel from "./TwoFactorPanel";

export const metadata = { title: "Instellingen: tweestapsverificatie" };

export default async function BeheerTweestapsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factorId = data?.totp?.[0]?.id ?? null;

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.noodmap}
        color="success"
        title="Tweestapsverificatie"
        subtitle="Naast je wachtwoord een code uit een app op je telefoon, zodat een gestolen of geraden wachtwoord niet genoeg is."
      />
      <TwoFactorPanel factorId={factorId} />
    </div>
  );
}
