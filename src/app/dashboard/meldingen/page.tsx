import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { computeRemindersForUser, getSeenReminderIds } from "@/lib/notifications";
import { getHouseholdOwnerId } from "@/lib/household";
import MeldingenList from "./MeldingenList";

export const metadata = { title: "Meldingen" };

export default async function MeldingenPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [reminders, seenIds] = user
    ? await Promise.all([
        getHouseholdOwnerId(supabase).then((ownerId) => computeRemindersForUser(supabase, ownerId)),
        getSeenReminderIds(supabase, user.id),
      ])
    : [[], new Set<string>()];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.meldingen}
        color="gold"
        title="Meldingen"
        subtitle="Alle herinneringen op één plek — markeer ze als gezien zodra je ze niet meer in het belletje wilt zien."
      />

      <MeldingenList reminders={reminders} seenIds={[...seenIds]} />
    </div>
  );
}
