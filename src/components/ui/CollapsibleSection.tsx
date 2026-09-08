"use client";

import { useEffect, useState } from "react";

export default function CollapsibleSection({
  id,
  title,
  subtitle,
  defaultCollapsed = false,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  // Onthoudt de voorkeur per apparaat — niet iedereen heeft elke sectie nodig.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`collapsible-${id}`);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored !== null) setCollapsed(stored === "1");
    } catch {
      // Genegeerd: bijv. privénavigatie zonder toegang tot localStorage.
    }
  }, [id]);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`collapsible-${id}`, next ? "1" : "0");
      } catch {
        // Genegeerd.
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={toggle} className="flex items-center gap-2 text-left">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`shrink-0 text-muted transition-transform ${collapsed ? "-rotate-90" : ""}`}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
        <div>
          <h2 className="text-sm font-medium text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
      </button>
      {!collapsed && children}
    </div>
  );
}
