"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import { actionErrorMessage } from "@/lib/clientErrors";
import type { RestorePartPreview } from "@/lib/restore";
import { restoreBackupAction } from "./backupActions";

const rows = (n: number) => `${n} ${n === 1 ? "regel" : "regels"}`;

export default function RestoreDialog({ name, date, parts, onClose }: { name: string; date: string; parts: RestorePartPreview[]; onClose: () => void }) {
  const { showToast } = useToast();
  const [overwrite, setOverwrite] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const countOf = (part: RestorePartPreview) => part.missing + (overwrite ? part.changed : 0);
  const available = parts.filter((p) => countOf(p) > 0);
  const chosen = available.filter((p) => picked.has(p.key));
  const total = chosen.reduce((sum, p) => sum + countOf(p), 0);

  function toggle(key: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  async function handleRestore() {
    setSaving(true);
    setError(null);
    try {
      const restored = await restoreBackupAction(name, chosen.map((p) => p.key), overwrite);
      showToast(`Teruggezet: ${rows(restored)}.`);
      onClose();
    } catch (err) {
      setError(actionErrorMessage(err, "Terugzetten is mislukt. Er is niets veranderd."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditDialog open onClose={onClose} title={`Terugzetten van ${date}`}>
      <div className="flex flex-col gap-4 text-sm">
        <p className="text-xs text-muted">
          Er wordt niets verwijderd: wat je na deze back-up hebt toegevoegd, blijft staan. Vooraf maakt Stekkie een nieuwe back-up. Het gaat alleen om jouw huishouden. Instellingen, accounts en
          de gegevens van kinderen horen er niet bij.
        </p>

        <label className="flex items-start gap-2 text-foreground">
          <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} className="mt-0.5" />
          <span>
            Ook terugdraaien wat sindsdien is gewijzigd
            <span className="block text-xs text-muted">Zonder dit vinkje komt alleen terug wat nu weg is.</span>
          </span>
        </label>

        {available.length === 0 ? (
          <p className="rounded-lg bg-black/5 px-3 py-2 text-muted">{overwrite ? "Alles staat er nog precies zo in als in deze back-up." : "Er is niets weg ten opzichte van deze back-up."}</p>
        ) : (
          <fieldset className="flex flex-col divide-y divide-border">
            <legend className="pb-1 text-xs text-muted">Wat wil je terugzetten?</legend>
            {available.map((part) => (
              <label key={part.key} className="flex items-center gap-2 py-2 text-foreground">
                <input type="checkbox" checked={picked.has(part.key)} onChange={() => toggle(part.key)} />
                <span className="flex-1">{part.label}</span>
                <span className="text-right text-xs text-muted">
                  {[part.missing > 0 && `${part.missing} weg`, overwrite && part.changed > 0 && `${part.changed} gewijzigd`].filter(Boolean).join(", ")}
                </span>
              </label>
            ))}
          </fieldset>
        )}

        {error && <p className="text-xs text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button type="button" onClick={handleRestore} disabled={saving || total === 0}>
            {saving ? "Bezig…" : total > 0 ? `${rows(total)} terugzetten` : "Terugzetten"}
          </Button>
          <button type="button" onClick={onClose} disabled={saving} className="text-xs text-muted hover:text-foreground">
            Annuleren
          </button>
        </div>
      </div>
    </EditDialog>
  );
}
