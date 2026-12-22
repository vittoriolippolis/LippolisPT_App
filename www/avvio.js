/* Logo LP e schermata di avvio animata, nel colore scelto dal cliente.
 * Script classico, va caricato subito dopo <body> così copre la pagina dal primo disegno.
 * Android mostra per forza una sua schermata prima della pagina, con icona e fondo del manifest: in
 * manifest-android.webmanifest l'icona di avvio è vuota e il fondo è PRIMA, lo stesso colore da cui parte
 * l'animazione. Così si passa dal fondo scuro al colore del cliente e la L e la P si disegnano da zero.
 * PRIMA è anche il colore della barra di sistema in basso (theme_color): è quello della barra delle schede scura.
 * index.html e athlete.html/coach.html si passano l'ora di partenza: cambiando pagina l'animazione continua.
 */
(function (root, factory) {
  const api = factory(typeof window !== "undefined" && typeof document !== "undefined" ? window : null);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LippolisAvvio = api;
})(this, function (win) {
  "use strict";
  const VERDE = "#12C7A2", PRIMA = "#1A1E1D", CHIAVE_COLORE = "lpt-avvio-colore", CHIAVE_AVVIO = "lpt-avvio";
  const DURATA = 1400, RIPRESA = 20000, LIMITE = 8000;
  const PATH_L = "M8 17L29 8V71H94L88 92H8Z";
  const PATH_P = "M36 8H70a22 22 0 0 1 0 44H58V55L36 64.5Z M58 25V35H69a5 5 0 0 0 0-10Z";
  const PIEGA = 'transform="translate(11.5 0) skewX(-12)"';

  // ---------- Colori (puro) ----------
  const valido = (hex) => /^#[0-9a-f]{6}$/i.test(String(hex || ""));
  function luminanza(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255);
  }
  function scurisci(hex, l) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, m = (mx + mn) / 2;
    const s = d ? (m > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)) : 0;
    const h = !d ? 0 : mx === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
    const f = (k0) => { const k = (k0 + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, "0"); };
    return "#" + f(0) + f(8) + f(4);
  }
  // fondo = colore del cliente; la L è bianca e la P scura, salvo sui fondi quasi bianchi (Nero carbonio)
  function colori(hex) {
    const fondo = valido(hex) ? hex : VERDE;
    if (fondo.toUpperCase() === VERDE) return { fondo: VERDE, l: "#FFFFFF", p: "#04231B" };
    if (luminanza(fondo) > 0.6) return { fondo, l: "#151A19", p: "#6B7572" };
    return { fondo, l: "#FFFFFF", p: scurisci(fondo, 0.1) };
  }

  function logo(animato) {
    const L = '<path d="' + PATH_L + '" fill="var(--logo-l,#fff)"/>', P = '<path d="' + PATH_P + '" fill="var(--logo-p,#04231B)" fill-rule="evenodd"/>';
    if (!animato) return '<svg viewBox="0 0 100 100" aria-hidden="true"><g ' + PIEGA + ">" + L + P + "</g></svg>";
    const maschera = (id, d, w) => '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="140"><path class="av-tratto ' + id + '" d="' + d + '" pathLength="1" fill="none" stroke="#fff" stroke-width="' + w + '" stroke-linecap="square"/></mask>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><g ' + PIEGA + ">" + maschera("av-ml", "M18 2V82H100", 30) + maschera("av-mp", "M47 70V18H70a12 12 0 0 1 0 24H56", 25)
      + '<g class="av-ombra">' + L + P + '</g><g mask="url(#av-ml)">' + L + '</g><g mask="url(#av-mp)">' + P + "</g></g></svg>";
  }

  // Quanto è già passato dall'inizio: null = avvio già visto in questa apertura dell'app
  function trascorso(salvato, adesso) {
    if (salvato === "fatto") return null;
    const t = adesso - Number(salvato || 0);
    return t >= 0 && t < RIPRESA ? t : 0;
  }

  const api = { colori, logo, trascorso, attivo: false, colore() {} };
  if (!win) return api;

  const doc = win.document, stile = doc.documentElement.style;
  const leggi = (s, k) => { try { return win[s].getItem(k); } catch (e) { return null; } };
  const scrivi = (s, k, v) => { try { win[s].setItem(k, v); } catch (e) {} };
  let velo = null, barra = "";

  function dipingi(el, hex) {
    const c = colori(hex);
    el.setProperty("--logo-fondo", c.fondo); el.setProperty("--logo-l", c.l); el.setProperty("--logo-p", c.p);
  }
  // Chiamata da app e pannello ogni volta che si applica il colore: logo subito, avvio dalla prossima apertura.
  api.colore = function (hex, ricorda) {
    if (!valido(hex)) return;
    dipingi(stile, hex);
    if (velo) dipingi(velo.style, hex);
    if (ricorda) scrivi("localStorage", CHIAVE_COLORE, hex);
  };

  const CSS = ".avvio{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;touch-action:manipulation}"
    + ".av-fondo{position:absolute;inset:0;background:var(--logo-fondo);animation:av-colore .35s calc(var(--t)*-1ms) both}"
    + ".av-logo{position:relative;width:min(38vw,168px);aspect-ratio:1;transform-origin:50% 50%}.av-logo svg{display:block;width:100%;height:100%}"
    + ".av-nome{position:absolute;left:0;right:0;top:calc(50% + min(19vw,84px) + 26px);text-align:center;overflow:hidden;font:600 26px/1.3 Archivo,system-ui,sans-serif;letter-spacing:-.03em;color:var(--logo-l)}"
    + ".av-nome span{display:block;animation:av-nome .45s calc(700ms - var(--t)*1ms) cubic-bezier(.22,1,.36,1) both}.av-nome b{font-weight:600;color:var(--logo-p)}"
    + ".av-ombra{opacity:.16;animation:av-ombra .2s calc(120ms - var(--t)*1ms) both}"
    + ".av-tratto{stroke-dasharray:1;animation:av-tratto .5s calc(150ms - var(--t)*1ms) cubic-bezier(.6,0,.25,1) both}.av-mp{animation-delay:calc(480ms - var(--t)*1ms)}"
    + "@keyframes av-colore{from{background:" + PRIMA + "}}@keyframes av-ombra{from{opacity:0}}"
    + "@keyframes av-tratto{from{stroke-dashoffset:1;opacity:0}1%{opacity:1}}@keyframes av-nome{from{opacity:0;transform:translateY(100%)}}"
    + "@media (prefers-reduced-motion:reduce){.avvio *{animation:none!important}}";

  const metaColore = () => doc.querySelector('meta[name="theme-color"]');
  function esci() {
    if (!velo) return;
    const v = velo, mosse = win.matchMedia("(prefers-reduced-motion:reduce)").matches;
    velo = null; api.attivo = false; scrivi("sessionStorage", CHIAVE_AVVIO, "fatto");
    const m = metaColore(); if (m && barra) m.setAttribute("content", barra);
    v.style.pointerEvents = "none";
    const via = () => v.remove();
    if (mosse || !v.animate) return via();
    const o = { duration: 420, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" };
    const segno = v.querySelector(".av-logo"), a = segno.getBoundingClientRect();
    const meta = doc.querySelector(".topbar .logo svg, .hero .mark svg"), b = meta && meta.getBoundingClientRect();
    v.querySelector(".av-fondo").animate({ opacity: [1, 0] }, o);
    v.querySelector(".av-nome").animate({ opacity: [1, 0] }, { ...o, duration: 160 });
    segno.animate(b && b.width && b.bottom > 0
      ? { transform: ["none", "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(" + b.width / a.width + ")"] }
      : { opacity: [1, 0] }, o);
    setTimeout(via, 430);
  }

  function avvia() {
    const t = trascorso(leggi("sessionStorage", CHIAVE_AVVIO), Date.now());
    if (t === null) return;
    const accesso = !!doc.querySelector('meta[name="lpt-pagina"][content="accesso"]');
    // Link per la password e «altro account»: si va dritti al modulo.
    if (accesso && (/type=|access_token|error/.test(win.location.hash) || /altro-account|code=/.test(win.location.search))) return;
    const inizio = Date.now() - t;
    scrivi("sessionStorage", CHIAVE_AVVIO, String(inizio));
    const s = doc.createElement("style"); s.textContent = CSS;
    velo = doc.createElement("div"); velo.className = "avvio"; velo.setAttribute("aria-hidden", "true");
    velo.style.setProperty("--t", t);
    dipingi(velo.style, leggi("localStorage", CHIAVE_COLORE) || VERDE);
    velo.innerHTML = '<div class="av-fondo"></div><div class="av-logo">' + logo(true) + '</div><div class="av-nome"><span>LIPPOLIS <b>PT</b></span></div>';
    velo.prepend(s); doc.body.prepend(velo); api.attivo = true;
    velo.addEventListener("click", esci);
    setTimeout(esci, LIMITE);

    const pronta = () => {
      const m = metaColore();
      if (m) { barra = m.getAttribute("content"); m.setAttribute("content", velo ? velo.style.getPropertyValue("--logo-fondo") : barra); }
      const fine = () => setTimeout(esci, Math.max(0, inizio + DURATA - Date.now()));
      if (!accesso) return fine();
      // Pagina di accesso: con una sessione salvata si resta coperti finché si apre l'app,
      // a meno che la pagina abbia qualcosa da dire (errore, primo accesso).
      let sessione = false;
      try { sessione = Object.keys(win.localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch (e) {}
      if (!sessione) return fine();
      const oss = new win.MutationObserver(() => { oss.disconnect(); esci(); });
      for (const id of ["message", "onboardingBox", "configError"]) { const el = doc.getElementById(id); if (el) oss.observe(el, { attributes: true }); }
      // sessione scaduta: il modulo non avvisa, quindi dopo poco si scopre comunque l'accesso
      setTimeout(esci, 5000);
    };
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", pronta); else pronta();
  }
  avvia();
  return api;
});
