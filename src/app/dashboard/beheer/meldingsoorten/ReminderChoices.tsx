"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { REMINDER_GROUPS } from "@/lib/reminderPrefs";
import { setEnabledReminders } from "./actions";

export default function ReminderChoices({ muted }: { muted: string[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [on, setOn] = useState<Set<string>>(new Set(REMINDER_GROUPS.map((g) => g.key).filter((k) => !muted.includes(k))));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = REMINDER_GROUPS.some((g) => on.has(g.key) === muted.includes(g.key));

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
      await setEnabledReminders([...on]);
      showToast("Opgeslagen.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
      <ul className="divide-y divide-border">
        {REMINDER_GROUPS.map((g) => (
          <li key={g.key}>
            <label className="flex cursor-pointer items-start gap-3 py-3">
              <input type="checkbox" checked={on.has(g.key)} onChange={() => toggle(g.key)} className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-medium text-foreground">{g.label}</span>
                <span className="block text-xs text-muted">{g.hint}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Dit geldt voor jullie allebei, want jullie delen één huishouden. Een soort die uit staat, geeft ook geen pushmelding meer.</p>
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="button" onClick={handleSave} disabled={busy || !changed} className="w-fit">
        {busy ? "Bezig…" : "Opslaan"}
      </Button>
    </div>
  );
}
