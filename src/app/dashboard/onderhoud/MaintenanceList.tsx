"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { daysBetween, formatDate, todayISO } from "@/lib/format";
import { nextMaintenanceDue } from "@/lib/maintenance";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { deleteMaintenanceTask, markMaintenanceDoneToday, updateMaintenanceTask } from "./actions";

type Task = {
  id: string;
  name: string;
  frequency_months: number;
  last_done: string | null;
  note: string | null;
};

export default function MaintenanceList({ tasks }: { tasks: Task[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingTask = tasks.find((t) => t.id === editingId) ?? null;

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateMaintenanceTask(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (tasks.length === 0) {
    return (
      <EmptyState scene="gereedschap" title="Nog geen onderhoud">Voeg toe wat regelmatig terugkomt, zoals de cv-ketel of de rookmelders. Stekkie herinnert je eraan.</EmptyState>
    );
  }

  const today = todayISO();

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {tasks.map((t) => {
          const due = nextMaintenanceDue(t.last_done, t.frequency_months);
          const days = daysBetween(today, due);
          const status =
            days <= 0
              ? { label: "Nu aan de beurt", color: "text-danger" }
              : days <= 30
                ? { label: `Over ${days} dagen`, color: "text-yellow-600" }
                : { label: `Over ${days} dagen`, color: "text-muted" };

          return (
            <div key={t.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditingId(t.id);
                  }}
                  className="text-left font-medium text-foreground hover:text-[var(--huis-accent)] hover:underline"
                >
                  {t.name}
                </button>
                <span className={`shrink-0 text-xs ${status.color}`}>{status.label}</span>
              </div>
              <p className="text-xs text-muted">
                Elke {t.frequency_months} {t.frequency_months === 1 ? "maand" : "maanden"}
                {t.last_done ? ` · laatst gedaan ${formatDate(t.last_done)}` : " · nog nooit gedaan"}
              </p>
              {t.note && <p className="text-sm text-muted">{t.note}</p>}
              <div className="mt-1 flex gap-3 border-t border-border pt-2">
                <form action={markMaintenanceDoneToday.bind(null, t.id)}>
                  <button type="submit" className="text-xs text-muted hover:text-[var(--huis-accent)]">
                    Nu gedaan
                  </button>
                </form>
                <ConfirmDeleteButton action={deleteMaintenanceTask.bind(null, t.id)} />
              </div>
            </div>
          );
        })}
      </div>

      <EditDialog open={editingTask !== null} onClose={() => setEditingId(null)} title="Onderhoud bewerken">
        {editingTask && (
          <form onSubmit={(e) => handleEditSubmit(editingTask.id, e)} className="flex flex-col gap-4">
            <Input label="Naam" name="name" defaultValue={editingTask.name} required />
            <Input
              label="Elke ... maanden"
              type="number"
              name="frequency_months"
              min="1"
              defaultValue={editingTask.frequency_months}
              required
            />
            <Input label="Laatst gedaan" type="date" name="last_done" defaultValue={editingTask.last_done ?? ""} />
            <Input label="Notitie" name="note" defaultValue={editingTask.note ?? ""} />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
