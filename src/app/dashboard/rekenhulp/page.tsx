import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import Rekenhulp from "./Rekenhulp";

export const metadata = { title: "Wat is normaal?" };

export default function RekenhulpPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.rekenhulp}
        color="teal"
        title="Wat is normaal?"
        subtitle="Klik je situatie aan en zie wat een realistisch bedrag is voor boodschappen, energie, kapper en meer."
      />
      <Rekenhulp />
    </div>
  );
}
