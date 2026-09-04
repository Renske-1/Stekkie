"use client";

import { useEffect } from "react";

export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Genegeerd: installeerbaarheid is een extra, geen vereiste.
      });
    }
  }, []);

  return null;
}
