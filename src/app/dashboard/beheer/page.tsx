import { createClient } from "@/lib/supabase/server";
import { HIDABLE_LINKS, NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getOverviewPhotoUrl } from "../actions";
import BeheerForm from "./BeheerForm";
import OverviewPhotoForm from "./OverviewPhotoForm";
import LockCodeForm from "./LockCodeForm";
import PushNotificationForm from "./PushNotificationForm";

export default async function BeheerPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("house_settings")
    .select("hidden_pages, overview_photo_path, lock_code_hash")
    .maybeSingle();

  const hiddenPages = settings?.hidden_pages ?? [];
  const photoUrl = await getOverviewPhotoUrl(settings?.overview_photo_path ?? null);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="accent"
        title="Beheer"
        subtitle="Verberg pagina&apos;s die je niet gebruikt uit het menu — bijvoorbeeld Schenkingen als daar niemand aan bijdraagt. De gegevens blijven gewoon bewaard; je kunt een pagina hier altijd weer zichtbaar maken."
      />

      <OverviewPhotoForm photoUrl={photoUrl} />

      <LockCodeForm hasLockCode={!!settings?.lock_code_hash} />

      <PushNotificationForm />

      <BeheerForm links={HIDABLE_LINKS} hiddenPages={hiddenPages} />
    </div>
  );
}
