const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../www/installa-app.js");

const UA = {
  iphone18: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  iphone26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0.7390.41 Mobile/15E148 Safari/604.1",
  iphoneInstagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0.0.0 (iPhone15,2; iOS 18_6; it_IT)",
  iphoneWebview: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  androidChrome: "Mozilla/5.0 (Linux; Android 15; 25069PTEBG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
  androidSamsung: "Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
  androidInstagram: "Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0 Android",
  androidWebview: "Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36",
};

test("riconosce telefono, browser e browser interni", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(UA).map(([k, ua]) => { const a = L.rilevaAmbiente(ua); return [k, [a.os, a.browser, a.inApp]]; })),
    {
      iphone18: ["ios", "safari", ""],
      iphone26: ["ios", "safari", ""],
      iphoneChrome: ["ios", "chrome", ""],
      iphoneInstagram: ["ios", "webview", "Instagram"],
      iphoneWebview: ["ios", "webview", "un'altra app"],
      androidChrome: ["android", "chrome", ""],
      androidSamsung: ["android", "samsung", ""],
      androidInstagram: ["android", "webview", "Instagram"],
      androidWebview: ["android", "webview", "un'altra app"],
    });
  // iPad che si presenta come Mac
  const ipad = L.rilevaAmbiente("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15", { platform: "MacIntel", maxTouchPoints: 5 });
  assert.equal(ipad.os, "ios");
  // Safari 26 congela "OS 18_6": conta la versione di Safari
  assert.equal(L.rilevaAmbiente(UA.iphone26).iosMajor, 26);
  assert.equal(L.rilevaAmbiente(UA.iphone18).iosMajor, 18);
});

test("sceglie cosa mostrare: tasto, passi, uscita dal browser interno, niente", () => {
  const m = (ua, extra) => L.modalita(L.rilevaAmbiente(ua, extra));
  assert.equal(m(UA.androidChrome, { prompt: true }), "bottone");
  assert.equal(m(UA.androidChrome, { install: true }), "bottone");
  assert.equal(m(UA.androidChrome), "passi");
  assert.equal(m(UA.iphone26), "passi");
  assert.equal(m(UA.iphoneInstagram), "esci");
  assert.equal(m(UA.androidInstagram, { prompt: false }), "esci");
  assert.equal(m(UA.iphone26, { standalone: true }), "fatto");
  assert.equal(m(UA.androidChrome, { nativa: true, prompt: true }), "nativa");
});

test("passi giusti per ogni telefono", () => {
  const passi = (ua) => L.passiInstallazione(L.rilevaAmbiente(ua)).map(p => p.testo.replace(/<[^>]+>/g, "")).join(" | ");
  assert.match(passi(UA.iphone26), /•••.*Condividi.*Aggiungi alla schermata Home.*Apri come app web/);
  assert.match(passi(UA.iphone18), /Condividi nella barra in basso.*Aggiungi alla schermata Home/);
  assert.match(passi(UA.iphoneChrome), /barra dell'indirizzo.*Aggiungi alla schermata Home/);
  assert.match(passi(UA.androidChrome), /⋮.*Installa app/);
  assert.match(passi(UA.androidSamsung), /≡.*Aggiungi pagina a.*Schermata Home/);
  assert.match(passi("Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/140.0 Mobile/15E148 Safari/605.1.15"), /Apri questa pagina con Safari/);
});

test("link per uscire dal browser interno, con l'invito", () => {
  const href = "https://lippolispt.web.app/invito.html?token=abc123";
  assert.equal(L.linkBrowserEsterno(L.rilevaAmbiente(UA.androidInstagram), href),
    "intent://lippolispt.web.app/invito.html?token=abc123#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(href) + ";end");
  assert.equal(L.linkBrowserEsterno(L.rilevaAmbiente(UA.iphoneInstagram), href), "x-safari-https://lippolispt.web.app/invito.html?token=abc123");
});

test("collegamenti nelle pagine: script in testa, worker con fetch, invito con ?token", () => {
  const read = (f) => fs.readFileSync(path.resolve(__dirname, "..", f), "utf8");
  const athlete = read("www/athlete.html");
  const head = athlete.slice(0, athlete.indexOf("</head>"));
  assert.match(head, /<script src="installa-app\.js\?v=[^"]+"><\/script>/);
  assert.match(athlete, /id="installaCard"/);
  assert.match(athlete, /id="pfInstalla"/);
  assert.match(read("www/invito.html"), /installa-app\.js/);
  const invite = read("www/src/client-invite.mjs");
  assert.match(invite, /location\.search\)\.get\("token"\)/);
  assert.match(invite, /segnaDopoRegistrazione/);
  const worker = read("www/chat-worker.js");
  assert.match(worker, /addEventListener\("fetch"/);
  assert.match(worker, /mode !== "navigate"/);
  const manifest = JSON.parse(read("www/manifest.webmanifest"));
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some(i => i.purpose === "maskable"));
  // regole grafiche anche nel modulo di installazione
  const js = read("www/installa-app.js");
  assert.doesNotMatch(js, /font-weight: ?(700|800|900)\b/);
  assert.doesNotMatch(js, /text-transform: ?uppercase/);
  assert.match(js, /prefers-reduced-motion/);
});
