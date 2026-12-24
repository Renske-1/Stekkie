"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import AddCard from "@/components/ui/AddCard";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { formatDate } from "@/lib/format";
import { addTask, deleteTask, toggleTask, updateTask } from "./actions";

export type Task = { id: string; title: string; assignee: "samen" | "person1" | "person2"; due_date: string | null; done: boolean };
type Names = { person1: string; person2: string };

const who = (assignee: Task["assignee"], names: Names) => (assignee === "samen" ? "Samen" : names[assignee]);

function Fields({ names, task }: { names: Names; task?: Task }) {
  return (
    <>
      <div className="sm:col-span-2">
        <Input label="Wat moet er gebeuren?" name="title" defaultValue={task?.title ?? ""} placeholder="Zolder opruimen" required />
      </div>
      <Select label="Wie?" name="assignee" defaultValue={task?.assignee ?? "samen"}>
        <option value="samen">Samen</option>
        <option value="person1">{names.person1}</option>
        <option value="person2">{names.person2}</option>
      </Select>
      <Input label="Uiterlijk (optioneel)" type="date" name="due_date" defaultValue={task?.due_date ?? ""} />
    </>
  );
}

export default function TakenBoard({ tasks, names, today }: { tasks: Task[]; names: Names; today: string }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"alles" | "samen" | "person1" | "person2">("alles");

  const editing = tasks.find((t) => t.id === editingId) ?? null;
  const visible = tasks.filter((t) => filter === "alles" || t.assignee === filter);
  const todo = visible
    .filter((t) => !t.done)
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  const done = visible.filter((t) => t.done);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addTask(new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setSaving(true);
    try {
      await updateTask(editing.id, new FormData(e.currentTarget));
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(task: Task) {
    try {
      await toggleTask(task.id, !task.done);
    } catch (err) {
      showToast(actionErrorMessage(err, "Bijwerken mislukt."), "error");
    }
  }

  const row = (task: Task) => (
    <li key={task.id} className="flex items-start gap-3 py-2.5">
      <input type="checkbox" checked={task.done} onChange={() => handleToggle(task)} className="mt-0.5 h-4 w-4 shrink-0" aria-label={task.done ? "Markeer als nog te doen" : "Markeer als klaar"} />
      <button type="button" onClick={() => { setError(null); setEditingId(task.id); }} className="min-w-0 flex-1 text-left">
        <span className={`block ${task.done ? "text-muted line-through" : "text-foreground"}`}>{task.title}</span>
        <span className="block text-xs text-muted">
          {who(task.assignee, names)}
          {task.due_date && (
            <span className={!task.done && task.due_date < today ? " text-danger" : ""}>
              {" · "}
              {!task.done && task.due_date < today ? "te laat, " : "uiterlijk "}
              {formatDate(task.due_date)}
            </span>
          )}
        </span>
      </button>
      <ConfirmDeleteButton action={deleteTask.bind(null, task.id)} />
    </li>
  );

  return (
    <>
      <AddCard open={open} onOpenChange={setOpen} label="Nieuwe taak" title="Nieuwe taak">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Fields names={names} />
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Wie">
        {([
          ["alles", "Allemaal"],
          ["samen", "Samen"],
          ["person1", names.person1],
          ["person2", names.person2],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full px-4 py-1.5 text-sm transition ${filter === value ? "bg-[var(--huis-accent)] text-white" : "border border-border text-foreground hover:bg-black/5"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        {todo.length === 0 ? <p className="text-sm text-muted">Niets te doen. 🎉</p> : <ul className="divide-y divide-border">{todo.map(row)}</ul>}
      </div>

      {done.length > 0 && (
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <h2 className="mb-1 text-sm font-medium text-muted">Klaar ({done.length})</h2>
          <ul className="divide-y divide-border">{done.map(row)}</ul>
        </div>
      )}

      <EditDialog open={editing !== null} onClose={() => setEditingId(null)} title="Taak bewerken">
        {editing && (
          <form onSubmit={handleEdit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Fields names={names} task={editing} />
            {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
