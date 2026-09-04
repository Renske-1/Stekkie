"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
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

export default function PlanningBoard({ tasks, editId }: { tasks: Task[]; editId: string | null }) {
  const [, startTransition] = useTransition();
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [view, setView] = useState<"bord" | "agenda">("bord");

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
            {items.map((t) =>
              t.id === editId ? (
                <div key={t.id} className="rounded-xl bg-black/5 p-4 shadow-sm">
                  <form action={updateTask.bind(null, t.id)} className="flex flex-col gap-2">
                    <input
                      name="name"
                      defaultValue={t.name}
                      required
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                    />
                    <input
                      name="contractor"
                      defaultValue={t.contractor ?? ""}
                      placeholder="Vakman / bedrijf"
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                    />
                    <select
                      name="status"
                      defaultValue={t.status}
                      required
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                    >
                      {STATUSSEN.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        name="start_date"
                        defaultValue={t.start_date ?? ""}
                        className="w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                      />
                      <input
                        type="date"
                        name="end_date"
                        defaultValue={t.end_date ?? ""}
                        className="w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                      />
                    </div>
                    <input
                      name="notes"
                      defaultValue={t.notes ?? ""}
                      placeholder="Notities"
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-[var(--huis-accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                      >
                        Opslaan
                      </button>
                      <Link
                        href="/dashboard/planning"
                        className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:bg-black/5"
                      >
                        Annuleren
                      </Link>
                    </div>
                  </form>
                </div>
              ) : (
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
                    <Link
                      href={`/dashboard/planning?edit=${t.id}`}
                      className="text-xs text-muted hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </Link>
                    <form action={deleteTask.bind(null, t.id)}>
                      <button type="submit" className="text-xs text-muted hover:text-danger">
                        Verwijderen
                      </button>
                    </form>
                  </div>
                </div>
              ),
            )}
          </div>
        );
          })}
        </div>
      )}
    </div>
  );
}
