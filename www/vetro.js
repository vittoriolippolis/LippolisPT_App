/* Colori della versione 2.0 «Vetro»: tutto nasce dal colore scelto e dal tema (chiaro o scuro).
 * La stessa funzione serve l'app dei clienti (applicaAccento) e il pannello coach (applicaAspetto): così restano uguali.
 * Le variabili --v-… passano da vetro.css, che le assegna a --device, --surface e così via: natale.css può coprirle.
 * Script classico: le funzioni pure servono anche ai test. L'aspetto è in vetro.css e vetro-coach.css.
 */
(function (root, factory) {
  const api = factory(typeof window !== "undefined" && typeof document !== "undefined" ? window : null);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LippolisVetro = api;
})(this, function (win) {
  "use strict";
  const FOTO_V = "20261229";
  // Il quasi bianco di «Nero carbonio» sparirebbe sul tema chiaro: lì diventa antracite.
  const CARBONIO = "#E6E9EC", CARBONIO_CHIARO = "#20262B";

  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  // t = quanto pesa il primo colore (0-1)
  const mix = (x, y, t) => { const p = rgb(x), q = rgb(y); return hex(...p.map((v, i) => v * t + q[i] * (1 - t))); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrasto = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  function hsl(h) {
    const [r, g, b] = rgb(h).map((c) => c / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    return [mx === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6, s, l];
  }
  const daHsl = (h, s, l) => { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return hex(f(0), f(8), f(4)); };
  const tra = (v, a, b) => Math.max(a, Math.min(b, v));

  const effettivo = (colore, scuro) => (!scuro && colore.toUpperCase() === CARBONIO ? CARBONIO_CHIARO : colore);

  function tavolozza(colore, scuro) {
    const a = effettivo(colore, scuro), [h, s, l] = hsl(a), c = rgb(a).join(","), k = lum(a);
    const nero = daHsl(h, Math.min(1, s), s ? 0.09 : 0.1);
    const on = contrasto(a, nero) >= contrasto(a, "#FFFFFF") ? nero : "#FFFFFF";
    const ai = scuro ? daHsl(h, Math.min(1, s * 0.9), tra(l + 0.2, 0.66, 0.8)) : daHsl(h, Math.min(1, s * 1.05), tra(l - 0.34, 0.2, 0.3));
    // l'alone dietro le pagine: con un accento quasi bianco o quasi nero serve un grigio medio
    const alone = k > 0.7 ? "#7D878D" : k < 0.05 ? "#C3CACE" : a;
    const comuni = {
      "--accent": a, "--accent-rgb": c, "--on-accent": on, "--accent-ink": ai, "--accent-btn": nero,
      "--accent-2": daHsl(h, s, Math.min(0.82, l + 0.08)), "--accent-dark": daHsl(h, s, Math.max(0.16, l - 0.16)),
      "--alone-rgb": rgb(alone).join(",")
    };
    // --accent-soft sta sui riquadri; --tinta-pagina sta sullo sfondo, che sul tema chiaro è già colorato
    const temi = scuro ? {
      "--v-bg": mix(a, "#060A0B", 0.10), "--v-p": mix(a, "#111819", 0.11), "--v-p2": mix(a, "#0A0F10", 0.06),
      "--v-ln": "rgba(255,255,255,.10)", "--v-ln2": "rgba(255,255,255,.20)", "--v-t": "#F3F8F7", "--v-m": mix(a, "#B4C0BF", 0.09),
      "--accent-soft": mix(a, "#111819", 0.24), "--tinta2": mix(a, "#111819", 0.36), "--tinta-pagina": mix(a, "#111819", 0.24),
      "--vetro": "rgba(255,255,255,.10)", "--filo": "rgba(255,255,255,.16)", "--lente": "rgba(255,255,255,.15)",
      "--barra": "linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,.07))," + mix(a, "#0A1012", 0.13) + "E0",
      // la barra in basso lascia vedere cosa c'è dietro: il fondo si scurisce quel tanto che basta per leggere le scritte
      "--barra-giu": "linear-gradient(rgba(255,255,255,.07),rgba(255,255,255,.02))," + mix(a, "#0A1012", 0.13) + (k > 0.6 ? "73" : "57"), "--sfoca-giu": "blur(11px) saturate(160%) brightness(" + (k > 0.6 ? ".44" : ".52") + ")",
      "--luce": "inset 0 1px 0 rgba(255,255,255,.34),inset 0 -1px 0 rgba(255,255,255,.07),0 18px 44px rgba(0,0,0,.42)"
    } : {
      "--v-bg": mix(a, "#F4F7F8", 0.12), "--v-p": "#FFFFFF", "--v-p2": mix(a, "#F1F4F5", 0.06),
      "--v-ln": "rgba(8,28,26,.11)", "--v-ln2": "rgba(8,28,26,.24)", "--v-t": "#0C1716", "--v-m": mix(nero, "#53625F", 0.20),
      "--accent-soft": mix(a, "#FFFFFF", 0.17), "--tinta2": mix(a, "#FFFFFF", 0.30), "--tinta-pagina": mix(a, "#FFFFFF", 0.30),
      "--vetro": "rgba(255,255,255,.58)", "--filo": "rgba(255,255,255,.9)", "--lente": k < 0.05 ? "rgba(8,28,26,.08)" : "rgba(" + c + ",.15)",
      "--barra": "rgba(255,255,255,.86)",
      "--barra-giu": "rgba(255,255,255,.5)", "--sfoca-giu": "blur(11px) saturate(160%)",
      "--luce": "inset 0 1px 0 #fff,0 14px 36px rgba(10,46,40,.18)"
    };
    return { ...comuni, ...temi };
  }

  // Sfumatura della foto LP: dal grigio del render ai colori del cliente (usata da scripts/foto-vetro.py e dai test).
  function sfumatura(colore, scuro) {
    const a = effettivo(colore, scuro), bg = tavolozza(colore, scuro)["--v-bg"];
    return scuro ? [[0, bg], [0.36, mix(a, bg, 0.44)], [0.62, a], [0.86, mix(a, "#FFFFFF", 0.34)], [1, "#FFFFFF"]]
      : [[0, bg], [0.30, mix(a, bg, 0.50)], [0.58, a], [0.84, mix(a, "#FFFFFF", 0.16)], [1, "#FFFFFF"]];
  }

  const api = { tavolozza, sfumatura, contrasto, mix, effettivo, applica() {} };
  if (!win) return api;

  // id = colore scelto (anche nome della foto); foto = false durante il tema natalizio, che ha la sua scena
  api.applica = function (colore, scuro, id, foto = true) {
    const stile = win.document.documentElement.style;
    for (const [nome, valore] of Object.entries(tavolozza(colore, scuro))) stile.setProperty(nome, valore);
    if (foto && /^[a-z]+$/.test(id || "")) stile.setProperty("--foto", 'url("' + new URL("img/vetro/" + id + "-" + (scuro ? "scuro" : "chiaro") + ".webp?v=" + FOTO_V, win.location.href).href + '")');
    else stile.removeProperty("--foto");
  };
  return api;
});
