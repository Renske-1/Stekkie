"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import { DEFAULT_LAYOUT, OVERVIEW_BLOCKS, moveBlock, type OverviewLayout } from "@/lib/overviewLayout";
import { saveOverviewLayout } from "./actions";

const label = new Map(OVERVIEW_BLOCKS.map((b) => [b.key, b]));

export default function OverviewLayoutForm({ initial }: { initial: OverviewLayout }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [order, setOrder] = useState(initial.order);
  const [hidden, setHidden] = useState(new Set(initial.hidden));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = JSON.stringify({ order, hidden: [...hidden].sort() }) !== JSON.stringify({ order: initial.order, hidden: [...initial.hidden].sort() });

  function toggle(key: string) {
    setHidden((prev) => {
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
      await saveOverviewLayout(order, [...hidden]);
      showToast("Opgeslagen. Overzicht is aangepast.");
      router.refresh();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setBusy(false);
    }
  }

  const arrow = "flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition hover:text-foreground disabled:opacity-30";

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
      <ul className="divide-y divide-border">
        {order.map((key, i) => {
          const block = label.get(key)!;
          const visible = !hidden.has(key);
          return (
            <li key={key} className="flex items-center gap-3 py-3">
              <input type="checkbox" checked={visible} onChange={() => toggle(key)} className="h-4 w-4 shrink-0" aria-label={`${block.label} tonen`} />
              <span className={`min-w-0 flex-1 ${visible ? "" : "opacity-50"}`}>
                <span className="block text-sm font-medium text-foreground">{block.label}</span>
                <span className="block text-xs text-muted">{block.hint}</span>
              </span>
              <button type="button" className={arrow} disabled={i === 0} onClick={() => setOrder((o) => moveBlock(o, key, "up"))} aria-label={`${block.label} omhoog`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 15l6-6 6 6" />
                </svg>
              </button>
              <button type="button" className={arrow} disabled={i === order.length - 1} onClick={() => setOrder((o) => moveBlock(o, key, "down"))} aria-label={`${block.label} omlaag`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted">&quot;Aan de slag&quot; verdwijnt vanzelf zodra alle stappen gedaan zijn. Een blok dat niets te tonen heeft (bijvoorbeeld de maandafsluiting) blijft gewoon weg.</p>
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={handleSave} disabled={busy || !changed}>
          {busy ? "Bezig…" : "Opslaan"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setOrder(DEFAULT_LAYOUT.order);
            setHidden(new Set(DEFAULT_LAYOUT.hidden));
          }}
          className="text-xs text-muted hover:text-foreground"
        >
          Standaard terugzetten
        </button>
      </div>
    </div>
  );
}
