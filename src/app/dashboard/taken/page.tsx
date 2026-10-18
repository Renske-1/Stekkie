import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { todayISO } from "@/lib/format";
import PageHeader from "@/components/PageHeader";
import TakenBoard, { type Task } from "./TakenBoard";

export const metadata = { title: "Taken" };

export default async function TakenPage() {
  const supabase = await createClient();
  const [{ data }, { data: split }] = await Promise.all([
    supabase.from("household_tasks").select("id, title, assignee, due_date, done").order("created_at", { ascending: true }),
    supabase.from("household_split").select("person1_name, person2_name").maybeSingle(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.taken}
        color="gold"
        title="Taken"
        subtitle="Wie doet wat in huis. Zet een klus op iemands naam of op jullie samen, en vink af zodra het klaar is."
      />
      <TakenBoard
        tasks={(data ?? []) as Task[]}
        names={{ person1: split?.person1_name || "Persoon 1", person2: split?.person2_name || "Persoon 2" }}
        today={todayISO()}
      />
    </div>
  );
}
