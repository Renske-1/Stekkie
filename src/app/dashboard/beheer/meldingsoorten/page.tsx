import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { sanitizeMuted } from "@/lib/reminderPrefs";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ReminderChoices from "./ReminderChoices";

export const metadata = { title: "Instellingen: welke meldingen" };

export default async function BeheerMeldingsoortenPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("household_settings").select("muted_reminders").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.meldingen}
        color="gold"
        title="Welke meldingen"
        subtitle="Kies welke herinneringen je wilt krijgen, in het belletje en als pushmelding."
      />
      <ReminderChoices muted={sanitizeMuted(data?.muted_reminders)} />
    </div>
  );
}
