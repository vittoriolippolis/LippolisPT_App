self.addEventListener("notificationclick", event => {
  event.notification.close();
  const data = event.notification.data;
  const role = data?.role === "coach" ? "coach" : "athlete";
  const page = role === "coach" && data?.destination === "calendar" ? "calendar"
    : role === "athlete" && data?.destination === "workout" ? "workout" : "chat";
  const clientId = role === "coach" && page === "chat" && /^[\da-f-]{36}$/i.test(data?.clientId) ? data.clientId : "";
  const destination = new URL(role + ".html#" + page + (clientId ? "/" + clientId : ""), self.registration.scope);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const target = windows.find(client => new URL(client.url).pathname === destination.pathname);
    if (target) {
      await target.focus();
      target.postMessage({ type: "open-notification", destination: page, clientId });
    } else {
      await self.clients.openWindow(destination.href);
    }
  })());
});
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil((async () => {
  if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
  await self.clients.claim();
})()));

// Le pagine arrivano sempre dalla rete (nessuna cache: gli aggiornamenti restano immediati).
// Senza connessione mostra un avviso invece della pagina di errore del browser.
// Questo gestore serve anche a Chrome per proporre l'installazione dell'app.
const OFFLINE = `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LIPPOLIS PT</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#E1E2E3;color:#141716;text-align:center;padding:24px">
<div><p style="font-size:18px;font-weight:600;margin:0 0 8px">Sei senza connessione</p><p style="margin:0 0 18px;color:#5c6461">Controlla la rete e riprova.</p>
<button onclick="location.reload()" style="font:inherit;font-weight:600;padding:12px 20px;border:0;border-radius:12px;background:#12C7A2;color:#04231B">Riprova</button></div></body></html>`;
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith((async () => {
    try {
      const preload = await event.preloadResponse;
      if (preload) return preload;
      return await fetch(event.request);
    } catch (error) {
      return new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
  })());
});
