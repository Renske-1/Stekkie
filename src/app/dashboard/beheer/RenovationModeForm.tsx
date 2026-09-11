"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { setRenovationMode } from "./actions";

export default function RenovationModeForm({ renovationMode }: { renovationMode: boolean }) {
  const { showToast } = useToast();
  const [enabled, setEnabled] = useState(renovationMode);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    try {
      await setRenovationMode(next);
    } catch (err) {
      setEnabled(!next);
      showToast(err instanceof Error ? err.message : "Opslaan mislukt.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-foreground">Verbouwing of verhuizing</h2>
          <p className="mt-1 text-xs text-muted">
            Zet aan als je aan het (ver)bouwen of verhuizen bent — dan verschijnen Planning,
            Aankopen, Bouwfoto&apos;s, Inspiratie, Tijdlijn en Boodschappen in het menu. Uit,
            dan blijft alleen het huishoudelijke deel zichtbaar. Niets van je gegevens gaat
            hierbij verloren.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={toggle}
          disabled={saving}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            enabled ? "bg-[var(--huis-accent)]" : "bg-black/15"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              enabled ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
