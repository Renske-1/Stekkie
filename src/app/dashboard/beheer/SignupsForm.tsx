"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { setSignupsOpen } from "./actions";

export default function SignupsForm({ signupsOpen }: { signupsOpen: boolean }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(signupsOpen);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    setSaving(true);
    try {
      await setSignupsOpen(next);
      showToast(next ? "Registratie staat open." : "Registratie is gesloten.");
    } catch (err) {
      setOpen(!next);
      showToast(err instanceof Error ? err.message : "Opslaan mislukt.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-foreground">Nieuwe accounts toestaan</h2>
          <p className="mt-1 text-xs text-muted">
            {open
              ? "Iedereen kan nu een account maken: op de landingspagina staat de knop Gratis account maken."
              : "Alleen bestaande accounts kunnen inloggen. De registreerknoppen zijn verborgen en nieuwe accounts worden ook technisch geweigerd."}
          </p>
          <p className="mt-2 text-xs text-muted">
            Staat registratie dicht, dan kun je ook geen persoon uitnodigen via het Supabase-dashboard. Zet het
            dan even open, nodig diegene uit, en sluit het weer.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={open}
          aria-label="Nieuwe accounts toestaan"
          onClick={toggle}
          disabled={saving}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            open ? "bg-[var(--huis-accent)]" : "bg-black/15"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              open ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
