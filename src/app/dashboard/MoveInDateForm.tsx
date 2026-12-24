"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { updateMoveInDate } from "./actions";

export default function MoveInDateForm({ moveInDate }: { moveInDate: string | null }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateMoveInDate(new FormData(e.currentTarget));
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <input
          type="date"
          name="move_in_date"
          aria-label="Verwachte verhuisdatum"
          defaultValue={moveInDate ?? ""}
          className="rounded-lg border border-border bg-surface px-2 py-1 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg border border-border px-3 py-1 text-xs text-muted hover:bg-black/5 disabled:opacity-60"
        >
          {saving ? "Bezig…" : "Opslaan"}
        </button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </form>
  );
}
