import { createClient } from "@/lib/supabase/server";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import LockCodeForm from "../LockCodeForm";

export const metadata = { title: "Instellingen: toegangscode" };

export default async function BeheerToegangscodePage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("house_settings").select("lock_code_hash").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.toegangscode}
        color="gold"
        title="Toegangscode"
        subtitle="Een vergrendelscherm na inactiviteit, en een extra check bij het openen van Documenten."
      />
      <LockCodeForm hasLockCode={!!settings?.lock_code_hash} />
    </div>
  );
}
