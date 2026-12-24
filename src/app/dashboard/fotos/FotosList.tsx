"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { useToast } from "@/components/ToastProvider";
import { deletePhoto, movePhotoToDocuments, updatePhoto } from "./actions";

function isPdf(path: string) {
  return path.toLowerCase().endsWith(".pdf");
}

function fileName(path: string) {
  return path.split("/").pop()?.replace(/^\d+-/, "") ?? path;
}

type Photo = {
  id: string;
  storage_path: string;
  caption: string | null;
  taken_on: string | null;
  folder: string | null;
  url: string | null;
};

export default function FotosList({ rows }: { rows: Photo[] }) {
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  async function handleMoveToDocuments(p: Photo) {
    setMovingId(p.id);
    try {
      await movePhotoToDocuments(p.id, p.storage_path, p.caption);
      showToast("Verplaatst naar Documenten.");
    } catch (err) {
      showToast(actionErrorMessage(err, "Verplaatsen mislukt."), "error");
    } finally {
      setMovingId(null);
    }
  }

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  const byFolder = new Map<string, Photo[]>();
  for (const p of rows) {
    const key = p.folder ?? "";
    const list = byFolder.get(key) ?? [];
    list.push(p);
    byFolder.set(key, list);
  }
  const groups = [...byFolder.entries()].sort(([a], [b]) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updatePhoto(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (rows.length === 0) {
    return <p className="text-sm text-muted">Nog geen foto&apos;s geüpload.</p>;
  }

  return (
    <>
      {groups.map(([folder, items]) => (
        <div key={folder || "__none__"} className="flex flex-col gap-3">
          <h3 className="px-1 text-sm font-medium text-foreground">
            {folder || "Zonder map"} <span className="text-muted">({items.length})</span>
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-xl bg-surface shadow-sm">
                {p.url && isPdf(p.storage_path) ? (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-40 w-full flex-col items-center justify-center gap-2 bg-black/5 text-muted hover:bg-black/10"
                  >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M6 2h9l5 5v15H6z" strokeLinejoin="round" />
                      <path d="M15 2v5h5" strokeLinejoin="round" />
                    </svg>
                    <span className="max-w-[90%] truncate px-2 text-xs">{fileName(p.storage_path)}</span>
                  </a>
                ) : (
                  p.url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.url} alt={p.caption ?? "Bouwfoto"} className="h-40 w-full object-cover" />
                  )
                )}
                <div className="p-3">
                  {p.taken_on && <p className="text-xs text-muted">{formatDate(p.taken_on)}</p>}
                  {p.caption && <p className="text-sm text-foreground">{p.caption}</p>}
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setEditingId(p.id);
                      }}
                      className="text-xs text-muted hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveToDocuments(p)}
                      disabled={movingId === p.id}
                      className="text-xs text-muted hover:text-[var(--huis-accent)] disabled:opacity-60"
                    >
                      {movingId === p.id ? "Bezig…" : "Naar Documenten"}
                    </button>
                    <ConfirmDeleteButton action={deletePhoto.bind(null, p.id, p.storage_path)} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Foto bewerken">
        {editingRow && (
          <form onSubmit={(e) => handleEditSubmit(editingRow.id, e)} className="flex flex-col gap-4">
            <Input label="Map (optioneel)" list="fotomappen" name="folder" defaultValue={editingRow.folder ?? ""} />
            <Input label="Datum" type="date" name="taken_on" defaultValue={editingRow.taken_on ?? ""} />
            <Input label="Bijschrift" name="caption" defaultValue={editingRow.caption ?? ""} />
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
