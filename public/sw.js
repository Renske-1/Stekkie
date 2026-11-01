const CACHE_NAME = "stekkie-shell-v4";
// Tijdelijke bewaarplaats voor een foto die naar Stekkie is gedeeld; de pagina haalt hem daar weer op en ruimt hem op.
const SHARE_CACHE = "stekkie-delen";
const SHELL_URLS = ["/offline", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME && key !== SHARE_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Een bonnetje delen naar Stekkie: het bestand blijft op het apparaat (geen limiet van de server) en wordt in het
  // Huishoudboekje klaargezet om gelezen te worden.
  if (request.method === "POST" && new URL(request.url).pathname === "/delen") {
    event.respondWith(
      (async () => {
        try {
          const form = await request.formData();
          const file = form.get("bon");
          if (file && typeof file === "object" && file.size > 0) {
            const cache = await caches.open(SHARE_CACHE);
            await cache.put(
              "/delen-bestand",
              new Response(file, { headers: { "Content-Type": file.type || "application/octet-stream", "X-Filename": encodeURIComponent(file.name || "bon") } }),
            );
          }
        } catch {
          // Genegeerd: we sturen hoe dan ook door; zonder bestand is het formulier gewoon leeg.
        }
        return Response.redirect("/dashboard/huishoudboekje?delen=1", 303);
      })(),
    );
    return;
  }

  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline").then((res) => res || Response.error())),
    );
    return;
  }

  if (SHELL_URLS.includes(new URL(request.url).pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request)),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = { title: "Stekkie", body: "", href: "/dashboard" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Genegeerd: onverwachte payload, val terug op de standaardtekst.
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { href: data.href },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = event.notification.data?.href || "/dashboard";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (new URL(client.url).pathname === href && "focus" in client) return client.focus();
      }
      return self.clients.openWindow(href);
    }),
  );
});
