"use client";

import { useEffect, useState } from "react";
import { verifyLockCode } from "@/app/dashboard/lockActions";
import CodeKeypad from "@/components/ui/CodeKeypad";
import UploadForm from "./UploadForm";
import DocumentenList from "./DocumentenList";
import { getDocuments } from "./actions";

type DocumentRow = {
  id: string;
  name: string;
  note: string | null;
  storage_path: string;
  created_at: string;
  url: string | null;
};

/**
 * Documenten kunnen gevoelige informatie bevatten, dus als er een toegangscode is ingesteld
 * wordt de lijst pas bij de server opgevraagd (bestandsnamen incluis) nádat die code is bevestigd
 * — niet alleen visueel verborgen, de gegevens komen dan simpelweg nog niet mee met de pagina.
 */
export default function DocumentenGate({ hasLockCode }: { hasLockCode: boolean }) {
  const [unlocked, setUnlocked] = useState(!hasLockCode);
  const [rows, setRows] = useState<DocumentRow[] | null>(null);

  async function refresh() {
    const data = await getDocuments();
    setRows(data);
  }

  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    getDocuments().then((data) => {
      if (!cancelled) setRows(data);
    });
    return () => {
      cancelled = true;
    };
  }, [unlocked]);

  if (!unlocked) {
    return (
      <div className="flex flex-col items-center rounded-xl bg-[var(--color-sidebar-bg)] px-6 py-10 text-white">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-3 opacity-80" aria-hidden="true">
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <p className="mb-1 text-sm font-medium">Voer je toegangscode in</p>
        <p className="mb-4 max-w-xs text-center text-xs text-gray-300">
          Documenten kunnen gevoelige informatie bevatten, dus vragen we hier eerst je toegangscode.
        </p>
        <CodeKeypad onVerify={verifyLockCode} onSuccess={() => setUnlocked(true)} />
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
          <a href="/dashboard/beheer" className="underline hover:text-[var(--huis-accent)]">
            Beheer
          </a>{" "}
          om die eerst te moeten invoeren voor je Documenten kunt openen.
        </p>
      )}
      <UploadForm onUploaded={refresh} />
      <DocumentenList rows={rows} onChanged={refresh} />
    </>
  );
}
