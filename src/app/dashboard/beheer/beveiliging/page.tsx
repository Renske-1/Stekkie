import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ChangePasswordForm from "../ChangePasswordForm";
import LockCodeForm from "../LockCodeForm";
import TwoFactorPanel from "../tweestaps/TwoFactorPanel";

export const metadata = { title: "Instellingen: account en beveiliging" };

/** Alles over inloggen en je gegevens beschermen op één pagina. */
export default async function BeheerBeveiligingPage() {
  const supabase = await createClient();
  const [{ data: factors }, { data: settings }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.from("house_settings").select("lock_code_hash").maybeSingle(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.noodmap}
        color="success"
        title="Account en beveiliging"
        subtitle="Je wachtwoord, een extra code bij het inloggen, en een vergrendelscherm voor je telefoon."
      />
      <Block title="Wachtwoord" intro="Het wachtwoord waarmee je inlogt.">
        <ChangePasswordForm />
      </Block>
      <Block title="Tweestapsverificatie" intro="Naast je wachtwoord een code uit een app op je telefoon, zodat een gestolen wachtwoord niet genoeg is.">
        <TwoFactorPanel factorId={factors?.totp?.[0]?.id ?? null} />
      </Block>
      <Block title="Toegangscode" intro="Stekkie gaat op slot als je hem een tijdje niet gebruikt.">
        <LockCodeForm hasLockCode={!!settings?.lock_code_hash} />
      </Block>
    </div>
  );
}

function Block({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="px-1">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="text-xs text-muted">{intro}</p>
      </div>
      {children}
    </section>
  );
}
