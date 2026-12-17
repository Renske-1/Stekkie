import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import DocumentenGate from "./DocumentenGate";

export const metadata = { title: "Documenten" };

export default function DocumentenPage() {
  return (
    <DocumentenGate
      header={
        <PageHeader
          icon={NAV_ICON_PATHS.documenten}
          color="blue"
          title="Documenten"
          subtitle="Offertes, facturen, handleidingen en andere belangrijke bestanden op één plek."
        />
      }
    />
  );
}
