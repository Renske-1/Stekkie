"use client";

import { useEffect, useState } from "react";
import { verifyLockCode } from "@/app/dashboard/lockActions";
import CodeKeypad from "@/components/ui/CodeKeypad";
import Explorer from "./Explorer";
import { getDocuments } from "./actions";

type ExplorerData = Awaited<ReturnType<typeof getDocuments>> & { loadedAt: number };

/**
 * Documenten kunnen gevoelige informatie bevatten, dus als er een toegangscode is ingesteld
 * wordt de lijst pas bij de server opgevraagd (bestandsnamen incluis) nádat die code is bevestigd
 * — niet alleen visueel verborgen, de gegevens komen dan simpelweg nog niet mee met de pagina.
 */
export default function DocumentenGate({ hasLockCode }: { hasLockCode: boolean }) {
  const [unlocked, setUnlocked] = useState(!hasLockCode);
  const [rows, setRows] = useState<ExplorerData | null>(null);

  async function refresh() {
    const data = await getDocuments();
    setRows({ ...data, loadedAt: Date.now() });
  }

  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    getDocuments().then((data) => {
      if (!cancelled) setRows({ ...data, loadedAt: Date.now() });
    });
    return () => {
      cancelled = true;
    };
  }, [unlocked]);

  if (!unlocked) {
    return (
      <div className="relative flex flex-col items-center overflow-hidden rounded-2xl bg-gradient-to-b from-[var(--color-sidebar-bg)] to-[#161a13] px-6 py-12 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--color-accent), transparent 70%)" }}
        />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.07]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
        </span>
        <h2 className="relative mt-4 text-lg font-semibold tracking-tight">Voer je toegangscode in</h2>
        <p className="relative mb-6 mt-1 max-w-xs text-center text-sm text-white/60">
          Documenten kunnen gevoelige informatie bevatten, dus vragen we hier eerst je toegangscode.
        </p>
        <div className="relative">
          <CodeKeypad onVerify={verifyLockCode} onSuccess={() => setUnlocked(true)} />
        </div>
      </div>
    );
  }

  if (!rows) {
    return <p className="text-sm text-muted">Bezig met laden…</p>;
  }

  return (
    <>
      {!hasLockCode && (
        <p className="text-xs text-muted">
          Deze pagina is nu niet extra beveiligd. Stel een toegangscode in via{" "}
          <a href="/dashboard/beheer/toegangscode" className="underline hover:text-[var(--huis-accent)]">
            Instellingen
          </a>{" "}
          om die eerst te moeten invoeren voor je Documenten kunt openen.
        </p>
      )}
      <Explorer
        folders={rows.folders}
        documents={rows.documents}
        foldersEnabled={rows.foldersEnabled}
        loadedAt={rows.loadedAt}
        onChanged={refresh}
      />
    </>
  );
}
