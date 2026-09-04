import { createClient } from "@/lib/supabase/server";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { addTask } from "./actions";
import PlanningBoard from "./PlanningBoard";

const STATUSSEN = [
  { value: "gepland", label: "Gepland" },
  { value: "bezig", label: "Bezig" },
  { value: "klaar", label: "Klaar" },
];

export default async function PlanningPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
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

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe klus</h2>
        <form action={addTask} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="Naam" name="name" required />
          <Input label="Vakman / bedrijf" name="contractor" />
          <Select label="Status" name="status" required defaultValue="gepland">
            {STATUSSEN.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <Input label="Startdatum" type="date" name="start_date" />
          <Input label="Einddatum" type="date" name="end_date" />
          <Input label="Notities" name="notes" />
          <Button type="submit" className="sm:col-span-3 sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <PlanningBoard tasks={tasks} editId={editId ?? null} />
    </div>
  );
}
