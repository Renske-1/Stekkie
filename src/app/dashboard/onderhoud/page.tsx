import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddMaintenanceForm from "./AddMaintenanceForm";
import MaintenanceList from "./MaintenanceList";

export const metadata = { title: "Onderhoud" };

export default async function OnderhoudPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("maintenance_tasks")
    .select("*")
    .order("created_at", { ascending: true });

  const tasks = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.onderhoud}
        color="gold"
        title="Onderhoud"
        subtitle="Terugkerend onderhoud bijhouden — cv-ketel, dakgoot, rookmelders — met een herinnering zodra het weer aan de beurt is."
      />

      <AddMaintenanceForm />

      <MaintenanceList tasks={tasks} />
    </div>
  );
}
