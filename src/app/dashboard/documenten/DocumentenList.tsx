"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { deleteDocument, updateDocument } from "./actions";

type DocumentRow = {
  id: string;
  name: string;
  storage_path: string;
  created_at: string;
  url: string | null;
};

export default function DocumentenList({ rows }: { rows: DocumentRow[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateDocument(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface shadow-sm">
      <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="px-5 py-3 font-medium">Bestand</th>
            <th className="px-5 py-3 font-medium">Toegevoegd op</th>
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className="px-5 py-6 text-center text-muted">
                Nog geen documenten geüpload.
              </td>
            </tr>
          )}
          {rows.map((d) => (
            <tr key={d.id} className="border-b border-border last:border-0">
              <td className="px-5 py-3">
                <a
                  href={d.url ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--huis-accent)] underline"
                >
                  {d.name}
                </a>
              </td>
              <td className="px-5 py-3 text-muted">{formatDate(d.created_at)}</td>
              <td className="px-5 py-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditingId(d.id);
                  }}
                  className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                >
                  Bewerken
                </button>
                <form action={deleteDocument.bind(null, d.id, d.storage_path)} className="inline">
                  <button type="submit" className="text-xs text-muted hover:text-danger">
                    Verwijderen
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Bestand bewerken">
        {editingRow && (
          <form onSubmit={(e) => handleEditSubmit(editingRow.id, e)} className="flex flex-col gap-4">
            <Input label="Naam" name="name" defaultValue={editingRow.name} required />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </div>
  );
}
