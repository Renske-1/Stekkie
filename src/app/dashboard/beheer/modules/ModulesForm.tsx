"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { MODULES } from "@/lib/modules";
import { saveModules } from "./actions";

export default function ModulesForm({ enabled, renovation }: { enabled: string[]; renovation: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [on, setOn] = useState<Set<string>>(new Set(enabled));
  const [bouw, setBouw] = useState(renovation);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(key: string) {
    setOn((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleSave() {
    setBusy(true);
    setError(null);
    try {
      await saveModules([...on], bouw);
      showToast("Opgeslagen. Je menu is aangepast.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setBusy(false);
    }
  }

  const row = (checked: boolean, onChange: () => void, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 py-3">
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
      <p className="text-xs text-muted">Vast budget, Huishoudboekje en Agenda staan altijd aan.</p>
      <ul className="divide-y divide-border">
        {MODULES.map((m) => (
          <li key={m.key}>{row(on.has(m.key), () => toggle(m.key), m.label, m.hint)}</li>
        ))}
        <li>{row(bouw, () => setBouw((v) => !v), "Verbouwing of verhuizing", "Extra pagina's voor bouwkosten, bouwplanning, inrichting, inspiratie, foto's en schenkingen")}</li>
      </ul>
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="button" onClick={handleSave} disabled={busy} className="w-fit">
        {busy ? "Bezig…" : "Opslaan"}
      </Button>
    </div>
  );
}
