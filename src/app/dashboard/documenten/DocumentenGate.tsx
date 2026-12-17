"use client";

import { useEffect, useState } from "react";
import Explorer from "./Explorer";
import { getDocuments } from "./actions";

type ExplorerData = Awaited<ReturnType<typeof getDocuments>> & { loadedAt: number };

/** Laadt de documenten en toont de verkenner. Documenten vraagt geen aparte toegangscode meer (de app-brede vergrendeling na inactiviteit blijft wel). */
export default function DocumentenGate({ header }: { header: React.ReactNode }) {
  const [rows, setRows] = useState<ExplorerData | null>(null);

  async function refresh() {
    const data = await getDocuments();
    setRows({ ...data, loadedAt: Date.now() });
  }

  useEffect(() => {
    let cancelled = false;
    getDocuments().then((data) => {
      if (!cancelled) setRows({ ...data, loadedAt: Date.now() });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!rows) {
    return (
      <div className="flex flex-col gap-8">
        {header}
        <p className="text-sm text-muted">Bezig met laden…</p>
      </div>
    );
  }

  // Eenmaal open vult de verkenner de hele pagina, net als een venster van de Windows Verkenner.
  return (
    <Explorer
      folders={rows.folders}
      documents={rows.documents}
      foldersEnabled={rows.foldersEnabled}
      loadedAt={rows.loadedAt}
      onChanged={refresh}
    />
  );
}
