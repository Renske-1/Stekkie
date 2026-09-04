"use client";

import { useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteTask, updateTask, updateTaskStatus } from "./actions";
import PlanningCalendar from "./PlanningCalendar";

const STATUSSEN = [
  { value: "gepland", label: "Gepland" },
  { value: "bezig", label: "Bezig" },
  { value: "klaar", label: "Klaar" },
];

type Task = {
  id: string;
  name: string;
  contractor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  notes: string | null;
};

function periode(t: Task) {
  if (t.start_date && t.end_date) return `${formatDate(t.start_date)} – ${formatDate(t.end_date)}`;
  if (t.start_date) return `Vanaf ${formatDate(t.start_date)}`;
  if (t.end_date) return `Tot ${formatDate(t.end_date)}`;
  return null;
}

export default function PlanningBoard({ tasks }: { tasks: Task[] }) {
  const [, startTransition] = useTransition();
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [view, setView] = useState<"bord" | "agenda">("bord");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const editingTask = tasks.find((t) => t.id === editingId) ?? null;

  const byStatus = new Map<string, Task[]>();
  for (const t of tasks) {
    const list = byStatus.get(t.status) ?? [];
    list.push(t);
    byStatus.set(t.status, list);
  }

  function handleDrop(status: string, e: React.DragEvent) {
    e.preventDefault();
    setDragOverStatus(null);
    const id = e.dataTransfer.getData("text/plain");
    setDraggingId(null);
    if (!id) return;
    startTransition(() => {
      updateTaskStatus(id, status);
    });
  }

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEditError(null);
    setSavingEdit(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateTask(id, formData);
      setEditingId(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 self-start rounded-lg bg-surface p-1 shadow-sm">
        {(["bord", "agenda"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`rounded-md px-3 py-1 text-sm capitalize transition ${
              view === v ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:bg-black/5"
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {view === "agenda" ? (
        <PlanningCalendar tasks={tasks} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STATUSSEN.map((status) => {
        const items = byStatus.get(status.value) ?? [];
        return (
          <div
            key={status.value}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStatus(status.value);
            }}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={(e) => handleDrop(status.value, e)}
            className={`flex flex-col gap-3 rounded-xl p-2 transition ${
              dragOverStatus === status.value ? "bg-accent/10 ring-2 ring-[var(--huis-accent)]" : ""
            }`}
          >
            <h3 className="text-sm font-medium text-foreground">
              {status.label} <span className="text-muted">({items.length})</span>
            </h3>
            {items.length === 0 && (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
                {dragOverStatus === status.value ? "Zet hier neer" : "Geen klussen."}
              </p>
            )}
            {items.map((t) => (
              <div
                key={t.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", t.id);
                  e.dataTransfer.effectAllowed = "move";
                  setDraggingId(t.id);
                }}
                onDragEnd={() => setDraggingId(null)}
                className={`cursor-grab rounded-xl bg-surface p-4 shadow-sm active:cursor-grabbing ${
                  draggingId === t.id ? "opacity-40" : ""
                }`}
              >
                <p className="font-medium text-foreground">{t.name}</p>
                {t.contractor && <p className="text-sm text-muted">{t.contractor}</p>}
                {periode(t) && <p className="mt-1 text-xs text-muted">{periode(t)}</p>}
                {t.notes && <p className="mt-2 text-sm text-muted">{t.notes}</p>}
                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditError(null);
                      setEditingId(t.id);
                    }}
                    className="text-xs text-muted hover:text-[var(--huis-accent)]"
                  >
                    Bewerken
                  </button>
                  <form action={deleteTask.bind(null, t.id)}>
                    <button type="submit" className="text-xs text-muted hover:text-danger">
                      Verwijderen
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        );
          })}
        </div>
      )}

      <EditDialog open={editingTask !== null} onClose={() => setEditingId(null)} title="Klus bewerken">
        {editingTask && (
          <form onSubmit={(e) => handleEditSubmit(editingTask.id, e)} className="flex flex-col gap-4">
            <Input label="Naam" name="name" defaultValue={editingTask.name} required />
            <Input label="Vakman / bedrijf" name="contractor" defaultValue={editingTask.contractor ?? ""} />
            <Select label="Status" name="status" defaultValue={editingTask.status} required>
              {STATUSSEN.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Startdatum" type="date" name="start_date" defaultValue={editingTask.start_date ?? ""} />
              <Input label="Einddatum" type="date" name="end_date" defaultValue={editingTask.end_date ?? ""} />
            </div>
            <Input label="Notities" name="notes" defaultValue={editingTask.notes ?? ""} />
            {editError && <p className="text-xs text-danger">{editError}</p>}
            <Button type="submit" disabled={savingEdit} className="w-fit">
              {savingEdit ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </div>
  );
}
