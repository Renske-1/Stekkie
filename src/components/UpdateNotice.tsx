"use client";

import { useEffect, useState } from "react";

const BUILT_WITH = process.env.NEXT_PUBLIC_DEPLOYMENT_ID ?? "dev";
const CHECK_EVERY_MS = 3 * 60 * 1000;

/**
 * Meldt vriendelijk dat er een nieuwe versie van Stekkie is als de pagina al lang openstaat. Zonder verversen
 * kunnen knoppen dan een foutmelding geven omdat de pagina de nieuwe versie nog niet kent.
 */
export default function UpdateNotice() {
  const [outdated, setOutdated] = useState(false);

  useEffect(() => {
    if (BUILT_WITH === "dev") return;

    async function check() {
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const { id } = (await response.json()) as { id?: string };
        if (id && id !== BUILT_WITH) setOutdated(true);
      } catch {
        // Genegeerd: geen verbinding is geen reden om te waarschuwen.
      }
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    void check();
    const interval = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  if (!outdated) return null;

  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-space)+1rem)] md:bottom-4 z-[150] mx-auto flex w-[min(92vw,28rem)] items-center gap-3 rounded-2xl bg-[var(--color-sidebar-bg)] px-4 py-3 text-sm text-white shadow-xl print:hidden">
      <span className="flex-1">Er is een nieuwe versie van Stekkie. Ververs even om verder te gaan.</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-xl bg-[var(--huis-accent)] px-3 py-1.5 font-medium text-white transition hover:brightness-110"
      >
        Verversen
      </button>
    </div>
  );
}
