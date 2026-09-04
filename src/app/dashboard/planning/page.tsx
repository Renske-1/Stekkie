import { createClient } from "@/lib/supabase/server";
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
        <form action={addTask} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Naam</label>
            <input name="name" required className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Vakman / bedrijf</label>
            <input name="contractor" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Status</label>
            <select name="status" required defaultValue="gepland" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm">
              {STATUSSEN.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Startdatum</label>
            <input type="date" name="start_date" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Einddatum</label>
            <input type="date" name="end_date" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Notities</label>
            <input name="notes" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:col-span-3 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      <PlanningBoard tasks={tasks} editId={editId ?? null} />
    </div>
  );
}
