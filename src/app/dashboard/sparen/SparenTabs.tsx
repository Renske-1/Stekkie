"use client";

import { useState } from "react";

export default function SparenTabs({
  spaardoelen,
  spaarpotjes,
}: {
  spaardoelen: React.ReactNode;
  spaarpotjes: React.ReactNode;
}) {
  const [tab, setTab] = useState<"spaardoelen" | "spaarpotjes">("spaardoelen");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex gap-1 rounded-lg bg-surface p-1 shadow-sm sm:w-fit">
        {(
          [
            { key: "spaardoelen", label: "Spaardoelen" },
            { key: "spaarpotjes", label: "Spaarpotjes" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-md px-4 py-1.5 text-sm transition ${
              tab === t.key ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:bg-black/5"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "spaardoelen" ? spaardoelen : spaarpotjes}
    </div>
  );
}
