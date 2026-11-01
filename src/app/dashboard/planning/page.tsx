import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddTaskForm from "./AddTaskForm";
import PlanningBoard from "./PlanningBoard";

export const metadata = { title: "Bouwplanning" };

export default async function PlanningPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("planning_tasks")
    .select("*")
    .order("start_date", { ascending: true, nullsFirst: false });

  const tasks = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.planning}
        color="accent"
        title="Bouwplanning"
        subtitle="Klussen en vakmensen inplannen. Sleep een kaart naar een andere kolom om de status te wijzigen."
      />

      <AddTaskForm />

      <PlanningBoard tasks={tasks} />
    </div>
  );
}
