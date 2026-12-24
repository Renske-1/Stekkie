"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import { CHAPTERS, PRACTICAL_CHAPTERS } from "@/lib/noodmap";
import { CredentialsBox } from "../kinderen/KidForms";
import { createViewer, deleteViewer, resetViewerPassword, updateViewer, type ViewerCredentials } from "./actions";

export type ViewerRow = { viewer_id: string; name: string; relation: string | null; username: string; chapters: string[] };

function ChapterPicker({ initial }: { initial: string[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs text-muted">Welke onderdelen mag deze persoon lezen?</legend>
      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={() => setSelected(new Set(CHAPTERS.map((c) => c.id)))} className="rounded-full border border-border px-3 py-1 text-muted hover:text-foreground">
          Alles
        </button>
        <button type="button" onClick={() => setSelected(new Set(PRACTICAL_CHAPTERS))} className="rounded-full border border-border px-3 py-1 text-muted hover:text-foreground">
          Praktisch (noodcontacten, gezondheid, kinderen en huisdieren)
        </button>
        <button type="button" onClick={() => setSelected(new Set())} className="rounded-full border border-border px-3 py-1 text-muted hover:text-foreground">
          Niets
        </button>
      </div>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {CHAPTERS.map((c) => (
          <label key={c.id} className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" name="chapters" value={c.id} checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="h-4 w-4" />
            {c.title}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CreateViewerForm() {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<ViewerCredentials | null>(null);
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      setCredentials(await createViewer(new FormData(e.currentTarget)));
      setFormKey((k) => k + 1);
      showToast("Inlog aangemaakt.");
    } catch (err) {
      setError(actionErrorMessage(err, "Aanmaken mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (credentials) return <CredentialsBox credentials={credentials} onClose={() => setCredentials(null)} />;

  return (
    <form key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label="Naam" name="name" required maxLength={40} placeholder="Bijv. Oma Jos" />
        <Input label="Relatie (optioneel)" name="relation" maxLength={40} placeholder="Bijv. moeder, vriend, buurman" />
      </div>
      <Input
        label="Gebruikersnaam om mee in te loggen"
        name="username"
        required
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        placeholder="Bijv. oma.jos"
        hint="3 tot 20 tekens, kleine letters en cijfers. Het wachtwoord maakt Stekkie voor je."
      />
      <ChapterPicker initial={PRACTICAL_CHAPTERS} />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Inlog aanmaken"}
      </Button>
      <p className="text-xs text-muted">
        Deze persoon kan alleen lezen, nooit iets aanpassen, en ziet alleen de onderdelen die je aanvinkt. Geef de gegevens persoonlijk door.
      </p>
    </form>
  );
}

export function ViewerList({ viewers }: { viewers: ViewerRow[] }) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState<ViewerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<ViewerCredentials | null>(null);

  if (viewers.length === 0) return <p className="text-sm text-muted">Je hebt nog niemand toegang gegeven.</p>;

  async function handleReset(id: string) {
    if (!window.confirm("Een nieuw wachtwoord maken? Het oude wachtwoord werkt dan niet meer.")) return;
    try {
      setCredentials(await resetViewerPassword(id));
    } catch (err) {
      showToast(actionErrorMessage(err, "Mislukt."), "error");
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setSaving(true);
    try {
      await updateViewer(editing.viewer_id, new FormData(e.currentTarget));
      showToast("Opgeslagen.");
      setEditing(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {credentials && <CredentialsBox credentials={credentials} onClose={() => setCredentials(null)} />}
      <ul className="divide-y divide-border">
        {viewers.map((v) => (
          <li key={v.viewer_id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-sm">
              <p className="font-medium text-foreground">
                {v.name}
                {v.relation ? <span className="font-normal text-muted"> · {v.relation}</span> : null}
              </p>
              <p className="text-xs text-muted">
                Gebruikersnaam: {v.username} · mag {v.chapters.length} van {CHAPTERS.length} onderdelen lezen
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button type="button" onClick={() => setEditing(v)} className="text-[var(--huis-accent)] hover:underline">
                Onderdelen wijzigen
              </button>
              <button type="button" onClick={() => handleReset(v.viewer_id)} className="text-muted hover:text-foreground">
                Nieuw wachtwoord
              </button>
              <ConfirmDeleteButton
                action={deleteViewer.bind(null, v.viewer_id)}
                label="Toegang intrekken"
                confirmText={`Toegang van ${v.name} intrekken?`}
              />
            </div>
          </li>
        ))}
      </ul>

      <EditDialog open={editing !== null} onClose={() => setEditing(null)} title={`Toegang van ${editing?.name ?? ""}`}>
        {editing && (
          <form key={editing.viewer_id} onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Naam" name="name" required maxLength={40} defaultValue={editing.name} />
              <Input label="Relatie" name="relation" maxLength={40} defaultValue={editing.relation ?? ""} />
            </div>
            <ChapterPicker initial={editing.chapters} />
            {error && (
              <p role="alert" className="text-xs text-danger">
                {error}
              </p>
            )}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </div>
  );
}
