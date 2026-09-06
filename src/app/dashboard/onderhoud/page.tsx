import { createClient } from "@/lib/supabase/server";
import AddMaintenanceForm from "./AddMaintenanceForm";
import MaintenanceList from "./MaintenanceList";

export default async function OnderhoudPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("maintenance_tasks")
    .select("*")
    .order("created_at", { ascending: true });

  const tasks = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Onderhoud</h1>
        <p className="text-sm text-muted">
          Terugkerend onderhoud bijhouden — cv-ketel, dakgoot, rookmelders — met een herinnering
          zodra het weer aan de beurt is.
        </p>
      </div>

      <AddMaintenanceForm />

      <MaintenanceList tasks={tasks} />
    </div>
  );
}
