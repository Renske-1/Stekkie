import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { sanitizeMuted } from "@/lib/reminderPrefs";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import PushNotificationForm from "../PushNotificationForm";
import ReminderChoices from "../meldingsoorten/ReminderChoices";

export const metadata = { title: "Instellingen: meldingen" };

/** Welke herinneringen je krijgt, en of ze ook als melding op je telefoon komen. */
export default async function BeheerMeldingenPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("household_settings").select("muted_reminders").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.meldingen}
        color="gold"
        title="Meldingen"
        subtitle="Zet meldingen aan op je telefoon en kies waarover je een herinnering krijgt, zoals verjaardagen."
      />
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="text-sm font-semibold text-foreground">Op je telefoon</h2>
          <p className="text-xs text-muted">Krijg de herinneringen ook als melding, elke ochtend rond half acht.</p>
        </div>
        <PushNotificationForm />
      </section>
      <section className="flex flex-col gap-3">
        <div className="px-1">
          <h2 className="text-sm font-semibold text-foreground">Waarover</h2>
          <p className="text-xs text-muted">Geldt voor het belletje én voor de meldingen op je telefoon.</p>
        </div>
        <ReminderChoices muted={sanitizeMuted(data?.muted_reminders)} />
      </section>
    </div>
  );
}
