import { createClient } from "@/lib/supabase/server";
import { HIDABLE_LINKS } from "@/lib/navigation";
import { getOverviewPhotoUrl } from "../actions";
import BeheerForm from "./BeheerForm";
import OverviewPhotoForm from "./OverviewPhotoForm";

export default async function BeheerPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("house_settings")
    .select("hidden_pages, overview_photo_path")
    .maybeSingle();

  const hiddenPages = settings?.hidden_pages ?? [];
  const photoUrl = await getOverviewPhotoUrl(settings?.overview_photo_path ?? null);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Beheer</h1>
        <p className="text-sm text-muted">
          Verberg pagina&apos;s die je niet gebruikt uit het menu — bijvoorbeeld Schenkingen als daar
          niemand aan bijdraagt. De gegevens blijven gewoon bewaard; je kunt een pagina hier altijd
          weer zichtbaar maken.
        </p>
      </div>

      <OverviewPhotoForm photoUrl={photoUrl} />

      <BeheerForm links={HIDABLE_LINKS} hiddenPages={hiddenPages} />
    </div>
  );
}
