"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { removePushSubscription, savePushSubscription } from "./pushActions";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

type Status = "loading" | "unsupported" | "ios-niet-geinstalleerd" | "uit" | "aan";

export default function PushNotificationForm() {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setStatus("unsupported");
        return;
      }

      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
      if (isIos && !isStandalone) {
        setStatus("ios-niet-geinstalleerd");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      setStatus(existing ? "aan" : "uit");
    }
    check().catch(() => setStatus("unsupported"));
  }, []);

  async function inschakelen() {
    setError(null);
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Geen toestemming gekregen voor meldingen.");
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
      });

      await savePushSubscription(subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } });
      setStatus("aan");
    } catch (err) {
      setError(actionErrorMessage(err, "Inschakelen mislukt."));
    } finally {
      setBusy(false);
    }
  }

  async function uitschakelen() {
    setError(null);
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setStatus("uit");
    } catch (err) {
      setError(actionErrorMessage(err, "Uitschakelen mislukt."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Meldingen op dit apparaat</h2>
      <p className="mb-4 text-xs text-muted">
        Krijg dezelfde herinneringen als in het belletje (vuilnis, onderhoud, planning) ook als
        pushmelding, zonder de app te hoeven openen. Moet je op elk apparaat apart inschakelen.
      </p>

      {status === "loading" && <p className="text-sm text-muted">Bezig met laden…</p>}

      {status === "unsupported" && (
        <p className="text-sm text-muted">Deze browser ondersteunt geen pushmeldingen.</p>
      )}

      {status === "ios-niet-geinstalleerd" && (
        <p className="text-sm text-muted">
          Op de iPhone werkt dit alleen als de site aan het beginscherm is toegevoegd. Tik in Safari op
          &quot;Deel&quot; → &quot;Zet op beginscherm&quot;, open de app vanaf dat icoon, en kom dan hier terug.
        </p>
      )}

      {status === "uit" && (
        <Button type="button" onClick={inschakelen} disabled={busy} className="w-fit">
          {busy ? "Bezig…" : "Meldingen inschakelen"}
        </Button>
      )}

      {status === "aan" && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-[var(--huis-groen)]">Meldingen staan aan op dit apparaat.</p>
          <button type="button" onClick={uitschakelen} disabled={busy} className="text-xs text-muted hover:text-danger">
            {busy ? "Bezig…" : "Uitschakelen"}
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
