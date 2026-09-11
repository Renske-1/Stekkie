import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, computeEffectiveNavGroups } from "@/lib/navigation";
import { getSiteContent } from "@/lib/siteContent";
import PageHeader from "@/components/PageHeader";
import { getOverviewPhotoUrl } from "../actions";
import BeheerForm from "./BeheerForm";
import OverviewPhotoForm from "./OverviewPhotoForm";
import LockCodeForm from "./LockCodeForm";
import PushNotificationForm from "./PushNotificationForm";
import LandingContentForm from "./LandingContentForm";
import ChangePasswordForm from "./ChangePasswordForm";

export default async function BeheerPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("house_settings")
    .select("hidden_pages, overview_photo_path, lock_code_hash, nav_order, nav_groups, nav_labels, is_admin")
    .maybeSingle();

  const hiddenPages = settings?.hidden_pages ?? [];
  const groups = computeEffectiveNavGroups({
    groups: settings?.nav_groups ?? undefined,
    order: settings?.nav_order ?? undefined,
    labels: settings?.nav_labels ?? undefined,
  });
  const photoUrl = await getOverviewPhotoUrl(settings?.overview_photo_path ?? null);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="accent"
        title="Beheer"
        subtitle="Verberg pagina&apos;s die je niet gebruikt uit het menu — bijvoorbeeld Schenkingen als daar niemand aan bijdraagt. De gegevens blijven gewoon bewaard; je kunt een pagina hier altijd weer zichtbaar maken."
      />

      {settings?.is_admin ? (
        <>
          <div className="rounded-xl bg-accent/10 p-4 text-sm text-foreground">
            <p className="font-medium">Je hebt een beheerdersaccount.</p>
            <p className="mt-1 text-muted">
              Nieuwe functies test ik eerst via een aparte preview-link voordat ze voor iedereen
              live gaan. Jouw account is de enige met deze rol.
            </p>
          </div>
          <LandingContentForm content={await getSiteContent()} />
        </>
      ) : (
        <div className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
          Je gebruikt een normaal account. Je kunt hieronder je eigen weergave aanpassen; dat
          heeft geen invloed op andere accounts of op de website zelf.
        </div>
      )}

      <OverviewPhotoForm photoUrl={photoUrl} />

      <ChangePasswordForm />

      <LockCodeForm hasLockCode={!!settings?.lock_code_hash} />

      <PushNotificationForm />

      <BeheerForm groups={groups} hiddenPages={hiddenPages} />
    </div>
  );
}
