import { NAV_ICON_PATHS } from "@/lib/navigation";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import PushNotificationForm from "../PushNotificationForm";

export const metadata = { title: "Instellingen: pushmeldingen" };

export default function BeheerPushmeldingenPage() {
  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={NAV_ICON_PATHS.meldingen}
        color="teal"
        title="Pushmeldingen"
        subtitle="Dezelfde herinneringen als in het belletje, ook als melding op je telefoon."
      />
      <PushNotificationForm />
    </div>
  );
}
