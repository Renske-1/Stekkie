"use client";

import { NAV_SOLID_BG } from "@/lib/navigation";
import type { FeatureGroup } from "@/lib/siteContent";

export default function LandingPreview({
  heroTitle,
  heroSubtitle,
  heroImageUrl,
  featureGroups,
}: {
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string | null;
  featureGroups: FeatureGroup[];
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <p className="mb-3 text-xs font-medium tracking-wide text-muted uppercase">Voorbeeld</p>
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
        <div>
          <h3 className="text-lg font-semibold text-[var(--huis-donker)]">{heroTitle || "…"}</h3>
          <p className="mt-2 text-sm text-muted">{heroSubtitle || "…"}</p>
        </div>
        <div className="relative h-32 overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroImageUrl ?? "/huis-impressie.jpg"}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {featureGroups.map((group, i) => (
          <div key={i} className="rounded-lg bg-surface p-3 shadow-sm">
            <h4 className="text-xs font-semibold text-[var(--huis-donker)]">{group.title || "…"}</h4>
            <ul className="mt-2 flex flex-col gap-1 text-xs text-muted">
              {group.items.map((item, j) => (
                <li key={j} className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${NAV_SOLID_BG[group.color] ?? NAV_SOLID_BG.accent}`} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
