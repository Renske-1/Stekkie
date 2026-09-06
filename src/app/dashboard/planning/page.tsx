import { createClient } from "@/lib/supabase/server";
import AddTaskForm from "./AddTaskForm";
import PlanningBoard from "./PlanningBoard";

export default async function PlanningPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("planning_tasks")
    .select("*")
    .order("start_date", { ascending: true, nullsFirst: false });

  const tasks = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Planning</h1>
        <p className="text-sm text-muted">
          Klussen en vakmensen inplannen. Sleep een kaart naar een andere kolom om de status te
          wijzigen.
        </p>
      </div>

      <AddTaskForm />

      <PlanningBoard tasks={tasks} />
    </div>
  );
}
