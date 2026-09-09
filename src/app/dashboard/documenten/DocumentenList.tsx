"use client";

import { useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import CodeUnlockDialog from "@/components/ui/CodeUnlockDialog";
import { useToast } from "@/components/ToastProvider";
import { deleteDocument, moveDocumentToFotos, updateDocument } from "./actions";

type DocumentRow = {
  id: string;
  name: string;
  note: string | null;
  storage_path: string;
  created_at: string;
  url: string | null;
};

export default function DocumentenList({ rows, hasLockCode }: { rows: DocumentRow[]; hasLockCode: boolean }) {
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const pendingWindowRef = useRef<Window | null>(null);

  function handleOpen(d: DocumentRow) {
    if (!d.url) return;
    if (!hasLockCode) {
      window.open(d.url, "_blank", "noopener,noreferrer");
      return;
    }
    // Vast browsers blokkeren een window.open() die pas ná het (async) controleren van de code
    // gebeurt, want dat telt niet meer als een directe gebruikersactie. Daarom nu al een leeg
    // tabblad openen (dat mag wel, dit is de directe klik) en pas na een juiste code daarheen
    // navigeren.
    pendingWindowRef.current = window.open("about:blank", "_blank");
    setPendingUrl(d.url);
  }

  function handleUnlocked() {
    if (pendingWindowRef.current && pendingUrl) {
      pendingWindowRef.current.location.href = pendingUrl;
    }
    pendingWindowRef.current = null;
    setPendingUrl(null);
  }

  function handleCancelUnlock() {
    pendingWindowRef.current?.close();
    pendingWindowRef.current = null;
    setPendingUrl(null);
  }

  async function handleMoveToFotos(d: DocumentRow) {
    setMovingId(d.id);
    try {
      await moveDocumentToFotos(d.id, d.storage_path, d.name);
      showToast("Verplaatst naar Bouwfoto's.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Verplaatsen mislukt.", "error");
    } finally {
      setMovingId(null);
    }
  }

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
    <>
      {!hasLockCode && (
        <p className="mb-3 text-xs text-muted">
          Documenten openen zonder extra controle. Stel een toegangscode in via{" "}
          <a href="/dashboard/beheer" className="underline hover:text-[var(--huis-accent)]">
            Beheer
          </a>{" "}
          om die eerst te moeten invoeren — handig als er gevoelige informatie in kan staan.
        </p>
      )}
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
                <button
                  type="button"
                  onClick={() => handleOpen(d)}
                  className="text-left text-[var(--huis-accent)] underline"
                >
                  {d.name}
                </button>
                {d.note && <p className="text-xs text-muted">{d.note}</p>}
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
                <button
                  type="button"
                  onClick={() => handleMoveToFotos(d)}
                  disabled={movingId === d.id}
                  className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)] disabled:opacity-60"
                >
                  {movingId === d.id ? "Bezig…" : "Naar Bouwfoto's"}
                </button>
                <ConfirmDeleteButton action={deleteDocument.bind(null, d.id, d.storage_path)} formClassName="inline-flex" />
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
            <Input label="Notitie (optioneel)" name="note" defaultValue={editingRow.note ?? ""} placeholder="Bv. betaald op 9-9" />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
      </div>

      <CodeUnlockDialog
        open={pendingUrl !== null}
        onClose={handleCancelUnlock}
        onUnlocked={handleUnlocked}
        message="Voer je toegangscode in om dit document te openen."
      />
    </>
  );
}
