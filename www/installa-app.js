/* Installazione dell'app sulla schermata Home (iPhone e Android).
 * Script classico: va caricato nell'<head> così intercetta subito l'evento
 * beforeinstallprompt di Chrome. Espone window.LippolisInstalla; le funzioni
 * pure (riconoscimento del telefono, passi, link) sono esportate anche per i test.
 */
(function (root, factory) {
  const api = factory(typeof window !== "undefined" ? window : null);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LippolisInstalla = api;
})(this, function (win) {
  "use strict";

  const CHIAVE_FATTO = "lpt-app-installata";
  const CHIAVE_DOPO_REG = "lpt-installa-dopo-registrazione";

  // ---------- Riconoscimento (puro) ----------
  const IN_APP = [
    [/Instagram/i, "Instagram"],
    [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i, "Facebook"],
    [/WhatsApp/i, "WhatsApp"],
    [/Telegram/i, "Telegram"],
    [/TikTok|musical_ly|BytedanceWebview|trill/i, "TikTok"],
    [/Snapchat/i, "Snapchat"],
    [/LinkedInApp/i, "LinkedIn"],
    [/\bLine\//i, "Line"],
    [/MicroMessenger/i, "WeChat"],
    [/\bGSA\//i, "Google"],
  ];

  function rilevaAmbiente(ua, extra) {
    ua = String(ua || "");
    extra = extra || {};
    const iPadDesktop = extra.platform === "MacIntel" && (extra.maxTouchPoints || 0) > 1;
    const os = /iPhone|iPad|iPod/i.test(ua) || iPadDesktop ? "ios" : /Android/i.test(ua) ? "android" : "altro";
    let browser = "altro";
    if (os === "ios") {
      browser = /CriOS/i.test(ua) ? "chrome" : /FxiOS/i.test(ua) ? "firefox" : /EdgiOS/i.test(ua) ? "edge"
        : /OPiOS|OPT\//i.test(ua) ? "opera" : /Safari\//i.test(ua) ? "safari" : "webview";
    } else if (os === "android") {
      browser = /SamsungBrowser/i.test(ua) ? "samsung" : /Firefox\//i.test(ua) ? "firefox" : /EdgA/i.test(ua) ? "edge"
        : /OPR\/|Opera/i.test(ua) ? "opera" : /MiuiBrowser|XiaoMi/i.test(ua) ? "miui"
        : /; wv\)/.test(ua) ? "webview" : /Chrome\//i.test(ua) ? "chrome" : "altro";
    } else {
      browser = /Edg\//i.test(ua) ? "edge" : /Chrome\//i.test(ua) ? "chrome" : /Firefox\//i.test(ua) ? "firefox" : /Safari\//i.test(ua) ? "safari" : "altro";
    }
    let inApp = "";
    for (const [re, nome] of IN_APP) if (re.test(ua)) { inApp = nome; break; }
    if (!inApp && browser === "webview") inApp = "un'altra app";
    const versione = Number((ua.match(/Version\/(\d+)/) || [])[1]) || 0;
    // Da iOS 26 Safari "congela" la versione del sistema nell'user agent: vale quella di Safari.
    const iosMajor = os === "ios" ? Math.max(versione, Number((ua.match(/OS (\d+)_/) || [])[1]) || 0) : 0;
    return {
      os, browser, inApp, iosMajor,
      standalone: !!extra.standalone,
      nativa: !!extra.nativa,
      prompt: !!extra.prompt,
      install: !!extra.install,
    };
  }

  // Link per uscire dal browser interno di Instagram/WhatsApp ecc.
  function linkBrowserEsterno(amb, href) {
    const u = new URL(href);
    if (amb.os === "android") {
      return "intent://" + u.host + u.pathname + u.search
        + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(u.href) + ";end";
    }
    if (amb.os === "ios") return "x-safari-https://" + u.host + u.pathname + u.search + u.hash;
    return u.href;
  }

  // Che cosa mostrare: "fatto" | "nativa" | "esci" | "bottone" | "passi"
  function modalita(amb) {
    if (amb.nativa) return "nativa";
    if (amb.standalone) return "fatto";
    if (amb.inApp) return "esci";
    if (amb.prompt || amb.install) return "bottone";
    return "passi";
  }

  function nomeBrowserConsigliato(amb) { return amb.os === "ios" ? "Safari" : "Chrome"; }

  // Passi manuali, nel linguaggio dei menu del telefono. Icone: share, dots, vdots, menu, plus, check, open.
  function passiInstallazione(amb) {
    if (amb.os === "ios") {
      if (amb.browser === "chrome") return [
        { icona: "share", testo: "Tocca il tasto <b>Condividi</b> nella barra dell'indirizzo, in alto a destra" },
        { icona: "plus", testo: "Scorri e tocca <b>Aggiungi alla schermata Home</b>" },
        { icona: "check", testo: "Tocca <b>Aggiungi</b> in alto a destra" },
      ];
      if (amb.browser !== "safari") return [
        { icona: "open", testo: "Apri questa pagina con <b>Safari</b>: da qui l'iPhone non permette di aggiungerla" },
        { icona: "share", testo: "In Safari tocca <b>Condividi</b> e poi <b>Aggiungi alla schermata Home</b>" },
      ];
      if (amb.iosMajor >= 26) return [
        { icona: "dots", testo: "Tocca <b>•••</b> accanto alla barra dell'indirizzo e poi <b>Condividi</b>" },
        { icona: "plus", testo: "Scorri e tocca <b>Aggiungi alla schermata Home</b>" },
        { icona: "check", testo: "Lascia acceso <b>Apri come app web</b> e tocca <b>Aggiungi</b>" },
      ];
      return [
        { icona: "share", testo: "Tocca il tasto <b>Condividi</b> nella barra in basso" },
        { icona: "plus", testo: "Scorri e tocca <b>Aggiungi alla schermata Home</b>" },
        { icona: "check", testo: "Tocca <b>Aggiungi</b> in alto a destra" },
      ];
    }
    if (amb.os === "android") {
      if (amb.browser === "samsung") return [
        { icona: "menu", testo: "Tocca <b>≡</b> nella barra in basso" },
        { icona: "plus", testo: "Tocca <b>Aggiungi pagina a</b> e poi <b>Schermata Home</b>" },
        { icona: "check", testo: "Conferma con <b>Aggiungi</b>" },
      ];
      if (amb.browser === "firefox") return [
        { icona: "vdots", testo: "Tocca <b>⋮</b> nel menu del browser" },
        { icona: "plus", testo: "Tocca <b>Aggiungi alla schermata principale</b>" },
        { icona: "check", testo: "Conferma con <b>Aggiungi</b>" },
      ];
      if (amb.browser !== "chrome" && amb.browser !== "edge") return [
        { icona: "open", testo: "Apri questa pagina con <b>Chrome</b>: è il modo più sicuro per installarla" },
        { icona: "vdots", testo: "In Chrome tocca <b>⋮</b> e poi <b>Aggiungi a schermata Home</b>" },
      ];
      return [
        { icona: "vdots", testo: "Tocca <b>⋮</b> in alto a destra" },
        { icona: "plus", testo: "Tocca <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>)" },
        { icona: "check", testo: "Conferma con <b>Installa</b>" },
      ];
    }
    return [
      { icona: "open", testo: "Apri questo link dal telefono, con <b>Safari</b> su iPhone o <b>Chrome</b> su Android" },
    ];
  }

  const api = { rilevaAmbiente, linkBrowserEsterno, modalita, passiInstallazione, nomeBrowserConsigliato, CHIAVE_FATTO, CHIAVE_DOPO_REG };
  if (!win || !win.document) return api;

  // ---------- Browser ----------
  const doc = win.document;
  let promptRimandato = null;
  const ascoltatori = new Set();
  const avvisa = () => ascoltatori.forEach(fn => { try { fn(); } catch (e) {} });
  const leggi = k => { try { return win.localStorage.getItem(k); } catch (e) { return null; } };
  const scrivi = (k, v) => { try { v == null ? win.localStorage.removeItem(k) : win.localStorage.setItem(k, v); } catch (e) {} };

  win.addEventListener("beforeinstallprompt", ev => {
    ev.preventDefault(); promptRimandato = ev;
    // Se la finestra mostra i passi a mano, ora può offrire il tasto diretto.
    if (aperto && aperto.dataset.mod === "passi") aggiornaCorpo();
    avvisa();
  });
  win.addEventListener("appinstalled", () => { promptRimandato = null; scrivi(CHIAVE_FATTO, "1"); avvisa(); mostraFatto(); });

  function standalone() {
    try {
      if (win.navigator.standalone === true) return true;
      if (["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"].some(m => win.matchMedia("(display-mode: " + m + ")").matches)) return true;
      if (String(doc.referrer || "").startsWith("android-app://")) return true;
    } catch (e) {}
    return false;
  }
  function nativa() { try { return !!(win.Capacitor && win.Capacitor.isNativePlatform && win.Capacitor.isNativePlatform()); } catch (e) { return false; } }
  function ambiente() {
    const n = win.navigator;
    return rilevaAmbiente(n.userAgent, {
      platform: n.platform, maxTouchPoints: n.maxTouchPoints,
      standalone: standalone(), nativa: nativa(),
      prompt: !!promptRimandato, install: typeof n.install === "function",
    });
  }

  // Service worker con gestore fetch: serve a Chrome per proporre l'installazione.
  // È lo stesso file delle notifiche, così non ce ne sono due in concorrenza.
  function registraWorker() {
    try {
      if (nativa() || !("serviceWorker" in win.navigator) || !win.isSecureContext) return;
      const url = new URL("chat-worker.js", doc.baseURI);
      win.navigator.serviceWorker.getRegistration(url).then(r => {
        if (!r) return win.navigator.serviceWorker.register(url);
      }).catch(() => {});
    } catch (e) {}
  }
  if (doc.readyState === "complete") registraWorker(); else win.addEventListener("load", registraWorker, { once: true });

  // ---------- Interfaccia ----------
  const ICONE = {
    share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    vdots: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    open: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  };
  const svg = n => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONE[n] || "") + "</svg>";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const CSS = `
  .lpi-velo{position:fixed; inset:0; z-index:9999; background:rgba(3,9,8,.62); display:flex; align-items:flex-end; justify-content:center; padding:0;}
  .lpi-box:focus{outline:none;}
  .lpi-box{width:100%; max-width:520px; max-height:92vh; overflow:auto; background:var(--device,#fff); color:var(--text,#0C1716); border-radius:34px 34px 0 0; padding:24px 16px calc(16px + env(safe-area-inset-bottom)); font-family:var(--txt,inherit); -webkit-font-smoothing:antialiased;}
  .lpi-testa{display:flex; align-items:center; gap:16px; margin:0 6px 20px;}
  .lpi-testa img{width:64px; height:64px; border-radius:19px; flex:0 0 64px;}
  .lpi-testa h2{margin:0; font:600 25px/1.1 var(--disp,inherit); letter-spacing:-.015em;}
  .lpi-testa p{margin:6px 0 0; font-size:15px; color:var(--muted,#435753); line-height:1.4;}
  .lpi-nota{margin:9px 0 0; padding:15px 18px; border-radius:24px; background:var(--tinta-pagina,var(--accent-soft,#D7F5EF)); font-size:15px; line-height:1.45; color:var(--text,#0C1716);}
  .lpi-nota b{font-weight:600;} .lpi-nota summary{min-height:28px; font-weight:500; cursor:pointer;}
  .lpi-passi{list-style:none; margin:0; padding:0; display:grid; gap:7px;}
  .lpi-passi li{display:flex; align-items:center; gap:13px; min-height:70px; padding:10px 18px 10px 14px; border-radius:26px; background:var(--surface,#fff); font-size:16px; line-height:1.35;}
  .lpi-passi li b{font-weight:600;}
  .lpi-n{flex:0 0 20px; text-align:center; font:600 21px/1 var(--disp,inherit); color:var(--accent-ink,#06604D);}
  .lpi-ic{flex:0 0 48px; height:48px; border-radius:17px; display:grid; place-items:center; background:var(--accent,#12C7A2); color:var(--on-accent,#042A22);}
  .lpi-ic svg{width:22px; height:22px;}
  .lpi-ic svg circle{fill:currentColor; stroke:none;}
  .lpi-b{display:flex; align-items:center; justify-content:center; gap:10px; width:100%; min-height:62px; margin-top:9px; padding:0 20px; border:0; border-radius:31px; background:var(--accent,#12C7A2); color:var(--on-accent,#042A22); font:600 19px/1 var(--disp,inherit); box-shadow:inset 0 1px 0 rgba(255,255,255,.4); cursor:pointer; -webkit-appearance:none; appearance:none; text-decoration:none;}
  .lpi-b svg{width:21px; height:21px;}
  .lpi-b.sec{min-height:54px; background:var(--surface,#fff); color:var(--text,#0C1716); font-size:17px; box-shadow:none;}
  .lpi-piedi{display:flex; gap:8px; margin-top:12px;}
  .lpi-piedi button{flex:1; min-height:54px; padding:0 14px; border:0; border-radius:27px; background:var(--surface,#fff); color:var(--text,#0C1716); font:600 16px/1.15 var(--disp,inherit); cursor:pointer;}
  .lpi-piedi button.ok{flex:1.7; background:var(--accent,#12C7A2); color:var(--on-accent,#042A22);}
  .lpi-stato:empty{display:none;}
  .lpi-stato{margin:12px 6px 0; font-size:15px; line-height:1.4; color:var(--muted,#435753); text-align:center;}
  .lpi-velo.alto{align-items:flex-start;}
  .lpi-velo.alto .lpi-box{border-radius:0 0 34px 34px; max-height:78vh; padding-top:calc(18px + env(safe-area-inset-top)); padding-bottom:16px;}
  .lpi-freccia{position:fixed; z-index:10000; left:50%; transform:translateX(-50%); bottom:calc(10px + env(safe-area-inset-bottom)); padding:11px 18px 8px; border-radius:24px; background:var(--accent,#12C7A2); color:var(--on-accent,#042A22); font:600 15px/1.3 var(--txt,inherit); text-align:center; pointer-events:none; white-space:nowrap;}
  .lpi-freccia.destra{left:auto; right:12px; transform:none;}
  .lpi-freccia svg{display:block; margin:2px auto 0; width:24px; height:24px;}
  .lpi-freccia.destra svg{margin-right:6px;}
  .lpi-velo{animation:lpiVelo .2s ease-out;} .lpi-box{animation:lpiSu .3s cubic-bezier(.22,1,.36,1);}
  @keyframes lpiVelo{from{opacity:0}} @keyframes lpiSu{from{transform:translateY(40px); opacity:.6}}
  @media (prefers-reduced-motion: reduce){ .lpi-velo,.lpi-box{animation:none;} }
  @media (min-width:600px){ .lpi-velo{align-items:center;} .lpi-box{border-radius:34px; padding:28px 22px 20px;} }
  `;
  function stile() {
    if (doc.getElementById("lpi-css")) return;
    const s = doc.createElement("style"); s.id = "lpi-css"; s.textContent = CSS; doc.head.appendChild(s);
  }

  let aperto = null;
  function chiudi() {
    if (!aperto) return;
    aperto.remove(); aperto = null;
    doc.querySelectorAll(".lpi-freccia").forEach(n => n.remove());
    avvisa();
  }

  function listaPassi(passi) {
    return '<ol class="lpi-passi">' + passi.map((p, i) =>
      '<li><span class="lpi-n">' + (i + 1) + '</span><span class="lpi-ic">' + svg(p.icona) + "</span><span>" + p.testo + "</span></li>").join("") + "</ol>";
  }

  function contenuto(amb, opz) {
    const email = opz.email ? "<b>" + esc(opz.email) + "</b>" : "la tua email";
    const m = modalita(amb);
    if (m === "fatto" || m === "nativa") return '<div class="lpi-nota">L\'app è già installata: la stai usando dall\'icona sulla Home.</div>' + piedi(false);
    if (m === "esci") {
      const dove = nomeBrowserConsigliato(amb);
      return '<div class="lpi-nota">Hai aperto il link dentro <b>' + esc(amb.inApp) + "</b>: da qui il telefono non permette di installare l'app. Aprila con <b>" + dove + "</b>, ci vuole un tocco.</div>"
        + '<a class="lpi-b" id="lpiEsci" href="' + esc(linkBrowserEsterno(amb, opz.href || win.location.href)) + '">' + svg("open") + "Apri in " + dove + "</a>"
        + '<button type="button" class="lpi-b sec" id="lpiCopia">' + svg("copy") + "Copia il link</button>"
        + '<div class="lpi-nota">Se il tasto non funziona: tocca <b>' + (amb.os === "ios" ? "•••" : "⋮") + "</b> in alto e scegli <b>Apri in " + (amb.os === "ios" ? "Safari" : "Chrome") + "</b> (o <b>Apri nel browser</b>). Poi accedi con " + email + ".</div>"
        + '<p class="lpi-stato" id="lpiStato" role="status"></p>' + piedi(false);
    }
    if (m === "bottone") {
      return '<button type="button" class="lpi-b" id="lpiInstalla">' + svg("plus") + "Installa l'app</button>"
        + '<p class="lpi-stato" id="lpiStato" role="status">Si apre la finestra del telefono: tocca <b>Installa</b>.</p>'
        + '<details class="lpi-nota"><summary>Non succede niente?</summary>' + listaPassi(passiInstallazione(amb)) + "</details>" + piedi(true);
    }
    const ios = amb.os === "ios";
    return listaPassi(passiInstallazione(amb))
      + (ios ? '<div class="lpi-nota">Fatto questo, apri l\'app dall\'<b>icona sulla Home</b>. La prima volta ti chiede di accedere: usa ' + email + " e la tua password.</div>" : "")
      + '<p class="lpi-stato" id="lpiStato" role="status"></p>' + piedi(true);
  }
  function piedi(conFatto) {
    return '<div class="lpi-piedi"><button type="button" id="lpiDopo">' + (conFatto ? "Più tardi" : "Chiudi") + "</button>"
      + (conFatto ? '<button type="button" class="ok" id="lpiFatto">Fatto, l\'ho aggiunta</button>' : "") + "</div>";
  }

  function freccia(amb) {
    if (!frecciaUtile(amb)) return;
    const f = doc.createElement("div");
    // Safari 26 compatto e Safari classico hanno i comandi in basso; Chrome su iPhone in alto.
    f.className = "lpi-freccia" + (amb.iosMajor >= 26 ? " destra" : "");
    f.innerHTML = (amb.iosMajor >= 26 ? "Il tasto ••• è qui sotto" : "Il tasto Condividi è qui sotto") + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>';
    doc.body.appendChild(f);
  }

  function frecciaUtile(amb) { return amb.os === "ios" && amb.browser === "safari" && win.innerWidth < 700; }

  async function installaOra(stato) {
    const n = win.navigator;
    try {
      if (promptRimandato) {
        const ev = promptRimandato; promptRimandato = null;
        await ev.prompt();
        const scelta = await ev.userChoice.catch(() => ({}));
        if (scelta && scelta.outcome === "accepted") { scrivi(CHIAVE_FATTO, "1"); mostraFatto(); return; }
        if (stato) stato.innerHTML = "Installazione annullata. Puoi riprovare quando vuoi dal Profilo.";
        avvisa(); return;
      }
      if (typeof n.install === "function") {
        await n.install();
        scrivi(CHIAVE_FATTO, "1"); mostraFatto(); return;
      }
    } catch (e) {
      if (stato) stato.innerHTML = "Non si è aperta la finestra: segui i passi qui sotto.";
      const d = aperto && aperto.querySelector("details"); if (d) d.open = true;
      return;
    }
    if (stato) stato.innerHTML = "Segui i passi qui sotto.";
    const d = aperto && aperto.querySelector("details"); if (d) d.open = true;
  }

  function mostraFatto() {
    if (!aperto) return;
    const t = aperto.querySelector("#lpiTitolo"); if (t) t.textContent = "App installata";
    const box = aperto.querySelector(".lpi-box .lpi-corpo");
    if (box) box.innerHTML = '<div class="lpi-nota">Fatto. Trovi <b>LIPPOLIS PT</b> sulla schermata Home: da ora apri l\'app da lì.</div>' + piedi(false);
    lega({});
  }

  function lega(opz) {
    const q = id => aperto && aperto.querySelector("#" + id);
    const stato = q("lpiStato");
    const ins = q("lpiInstalla"); if (ins) ins.onclick = () => installaOra(stato);
    const dopo = q("lpiDopo"); if (dopo) dopo.onclick = chiudi;
    const fatto = q("lpiFatto"); if (fatto) fatto.onclick = () => { scrivi(CHIAVE_FATTO, "1"); chiudi(); };
    const copia = q("lpiCopia");
    if (copia) copia.onclick = async () => {
      const link = opz.href || win.location.href;
      try { await win.navigator.clipboard.writeText(link); if (stato) stato.textContent = "Link copiato: incollalo nella barra di " + (ambiente().os === "ios" ? "Safari" : "Chrome") + "."; }
      catch (e) { if (stato) stato.textContent = link; }
    };
  }

  function aggiornaCorpo() {
    if (!aperto) return;
    const amb = ambiente();
    aperto.dataset.mod = modalita(amb);
    aperto.classList.remove("alto");
    doc.querySelectorAll(".lpi-freccia").forEach(n => n.remove());
    aperto.querySelector(".lpi-corpo").innerHTML = contenuto(amb, aperto._opz || {});
    lega(aperto._opz || {});
  }

  function apri(opz) {
    opz = opz || {};
    chiudi(); stile();
    const amb = ambiente();
    const velo = doc.createElement("div");
    velo.className = "lpi-velo" + (modalita(amb) === "passi" && frecciaUtile(amb) ? " alto" : "");
    velo.innerHTML = '<div class="lpi-box" role="dialog" aria-modal="true" aria-labelledby="lpiTitolo">'
      + '<div class="lpi-testa"><img src="apple-touch-icon.png?v=20261221" alt=""><div><h2 id="lpiTitolo">' + esc(opz.titolo || "Metti l'app sulla Home") + "</h2>"
      + "<p>" + esc(opz.sottotitolo || "La apri con un tocco, a schermo intero, e ricevi le notifiche del coach.") + "</p></div></div>"
      + '<div class="lpi-corpo">' + contenuto(amb, opz) + "</div></div>";
    velo.addEventListener("click", e => { if (e.target === velo) chiudi(); });
    doc.addEventListener("keydown", function esc_(e) { if (e.key === "Escape") { chiudi(); doc.removeEventListener("keydown", esc_); } });
    doc.body.appendChild(velo);
    aperto = velo;
    velo._opz = opz;
    velo.dataset.mod = modalita(amb);
    lega(opz);
    if (modalita(amb) === "passi") freccia(amb);
    const box = velo.querySelector(".lpi-box");
    box.tabIndex = -1; box.focus({ preventScroll: true });
    return velo;
  }

  // Serve mostrare il tasto? No se l'app è già aperta dalla Home o è l'APK.
  function serve() { const a = ambiente(); return !a.standalone && !a.nativa; }
  // Card nella lista allenamenti: finché non ha detto "fatto" (su Android lo sappiamo da solo).
  function daSuggerire() { return serve() && leggi(CHIAVE_FATTO) !== "1"; }
  function dopoRegistrazione() {
    if (leggi(CHIAVE_DOPO_REG) !== "1") return false;
    scrivi(CHIAVE_DOPO_REG, null);
    return serve();
  }
  function segnaDopoRegistrazione() { scrivi(CHIAVE_DOPO_REG, "1"); }
  function onChange(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn); }

  return Object.assign(api, { apri, chiudi, serve, daSuggerire, dopoRegistrazione, segnaDopoRegistrazione, ambiente, onChange, installaOra });
});
