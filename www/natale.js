/* Tema natalizio «Prima neve»: attivo da solo dal 24 dicembre (nel 2026 dal 22) al 6 gennaio, ogni anno.
 * Ogni seduta conclusa accende una finestra della palestra, ogni serie una lucina.
 * Prova fuori periodo, valida fino a fine giornata: Profilo (solo sul dispositivo del PT) oppure ?natale=1 nell'indirizzo (?natale=0 spegne).
 * Script classico: le funzioni pure servono anche ai test. L'aspetto è in natale.css.
 */
(function (root, factory) {
  const win = typeof window !== "undefined" && typeof document !== "undefined" ? window : null;
  const api = factory(win);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LippolisNatale = api;
})(this, function (win) {
  "use strict";
  const ACCENTO = "#8FE0EC", BARRA = "#0B1822", PROVA = "lpt-natale-prova";
  const NEVE = "#F4FAFB", NOTTE = "#0B1822", LUCE = "#FFC85C", SPENTA = "#20394A";

  // Anno della stagione in corso (6 gennaio 2027 → 2026), null fuori periodo.
  function stagione(data) {
    const m = data.getMonth(), g = data.getDate();
    if (m === 11 && g >= (data.getFullYear() === 2026 ? 22 : 24)) return data.getFullYear(); // nel 2026 parte il 22, scelta di Vittorio
    if (m === 0 && g <= 6) return data.getFullYear() - 1;
    return null;
  }
  // Prova fuori periodo: dal link (?natale=1 / ?natale=0) o dal Profilo del PT. Resta sul dispositivo e scade a fine giornata.
  const oggi = () => new Date().toDateString();
  let prova = null;
  function provaTema(v) {
    prova = v;
    try { v == null ? win.localStorage.removeItem(PROVA) : win.localStorage.setItem(PROVA, JSON.stringify({ v, giorno: oggi() })); } catch (e) {}
  }
  if (win) {
    try {
      const q = new URLSearchParams(win.location.search).get("natale");
      if (q === "1" || q === "0") provaTema(q);
      else {
        const x = JSON.parse(win.localStorage.getItem(PROVA) || "null");
        if (x && x.giorno === oggi()) prova = x.v; else if (x) provaTema(null);
      }
    } catch (e) {}
  }
  // Il PT che è anche cliente di sé stesso: sul dispositivo c'è un accesso salvato da Personal Trainer.
  function dispositivoPT() {
    try { return Object.values(JSON.parse(win.localStorage.getItem("lpt_account_salvati") || "{}")).some((x) => x && x.role === "coach"); }
    catch (e) { return false; }
  }
  // Stagione visibile adesso: null se il tema non c'è (o è spento con la prova).
  function corrente(data) {
    data = data || new Date();
    if (prova === "0") return null;
    return stagione(data) ?? (prova === "1" ? data.getFullYear() : null);
  }

  const n1 = (v) => Math.round(v * 10) / 10;
  // Palestra sotto la neve: una finestra per ogni seduta della settimana.
  function scena(totale, accese, nuova) {
    const n = Math.max(1, Math.min(7, Number(totale) || 1)), on = Math.max(0, Math.min(n, Number(accese) || 0)), tutte = on === n;
    const passo = n <= 4 ? 37 : 32, larga = Math.max(118, n * passo + 16), x0 = 330 - larga, tetto = 74, c = x0 + larga / 2, base = 158;
    let g = "";
    if (!tutte) g += '<circle cx="316" cy="26" r="13" fill="' + NEVE + '"/><circle cx="321.5" cy="22" r="11.5" fill="#16303F"/>';
    g += '<path d="M-400 128Q-100 96 30 122T200 112T358 96T800 120V220H-400Z" fill="#24485A"/>';
    for (const [x, s] of [[x0 - 26, 1], [x0 - 56, 0.72]]) if (x > 12)
      g += '<path d="M' + n1(x - 17 * s) + " 160L" + x + " " + n1(160 - 60 * s) + "L" + n1(x + 17 * s) + ' 160Z" fill="#12303A"/><path d="M' + n1(x - 8 * s) + " " + n1(160 - 32 * s) + "L" + x + " " + n1(160 - 60 * s) + "L" + n1(x + 8 * s) + " " + n1(160 - 32 * s) + "q" + n1(-4 * s) + " " + n1(-5 * s) + " " + n1(-8 * s) + " " + n1(2 * s) + "q" + n1(-4 * s) + " " + n1(-6 * s) + " " + n1(-8 * s) + " " + n1(-2 * s) + 'Z" fill="' + NEVE + '"/>';
    g += '<path d="M' + x0 + " " + tetto + "h" + larga + "V" + (base + 14) + "H" + x0 + "ZM" + (x0 - 10) + " " + (tetto + 3) + "L" + c + " " + (tetto - 42) + "L" + (x0 + larga + 10) + " " + (tetto + 3) + 'Z" fill="' + NOTTE + '"/>';
    g += '<path d="M' + (x0 - 13) + " " + (tetto + 3) + "L" + c + " " + (tetto - 48) + "L" + (x0 + larga + 13) + " " + (tetto + 3) + "q2 8 -7 7q-7 6 -14 -2L" + c + " " + (tetto - 32) + "L" + (x0 + 9) + " " + (tetto + 7) + "q-7 7 -14 2q-10 2 -8 -6Z" + '" fill="' + NEVE + '"/>';
    g += '<path d="M' + (c - 12) + " " + (tetto - 11) + "v10M" + (c - 7) + " " + (tetto - 14) + "v16M" + (c + 7) + " " + (tetto - 14) + "v16M" + (c + 12) + " " + (tetto - 11) + "v10M" + (c - 7) + " " + (tetto - 6) + 'h14" fill="none" stroke="' + ACCENTO + '" stroke-width="3" stroke-linecap="round"/>';
    const inizio = c - (n * passo - (passo - 28)) / 2;
    for (let i = 0; i < n; i++) {
      const x = n1(inizio + i * passo), accesa = i < on;
      g += '<rect class="nt-fin' + (accesa ? " on" : "") + (nuova && i === on - 1 ? " nuova" : "") + '" x="' + x + '" y="' + (tetto + 18) + '" width="28" height="35" rx="2" fill="' + (accesa ? LUCE : SPENTA) + '"/><path d="M' + (x + 14) + " " + (tetto + 18) + "v35M" + x + " " + (tetto + 35) + 'h28" stroke="' + NOTTE + '" stroke-width="2.5"/><path d="M' + (x - 3) + " " + (tetto + 55) + "q2 -6 9 -5q8 -3 14 0q9 -2 11 5Z" + '" fill="' + NEVE + '"/>';
    }
    if (tutte) {
      let d = ""; for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 15; d += (k ? "L" : "M") + n1(c + r * Math.sin(k * Math.PI / 5)) + " " + n1(11 - r * Math.cos(k * Math.PI / 5)); }
      g += '<path class="nt-stella" d="' + d + 'Z" fill="' + LUCE + '"/>';
    }
    g += '<path d="M-400 158Q-100 176 20 158T200 164T358 154T800 160V260H-400Z" fill="' + NEVE + '"/>';
    return '<svg class="nt-scena" viewBox="0 -6 358 190" role="img" aria-label="Palestra sotto la neve: ' + on + " " + (on === 1 ? "finestra accesa" : "finestre accese") + " su " + n + '">' + g + "</svg>";
  }

  // Filo di luci: una per serie, su più file se sono tante.
  function luci(totale, fatte) {
    const n = Math.max(0, Math.min(60, Number(totale) || 0)); if (!n) return "";
    const file = Math.ceil(n / 15), perFila = Math.ceil(n / file); let g = "";
    for (let f = 0; f < file; f++) {
      const q = Math.min(perFila, n - f * perFila), w = 358 / perFila, y = 4 + f * 34;
      g += '<path d="M0 ' + y + ("q" + n1(w / 2) + " 11 " + (358 / perFila).toFixed(3) + " 0").repeat(perFila) + '" fill="none" stroke="#5B7685" stroke-width="2"/>';
      for (let i = 0; i < q; i++) {
        const x = n1((i + 0.5) * w), on = f * perFila + i < fatte;
        g += '<path d="M' + x + " " + (y + 4) + 'v5" stroke="#5B7685" stroke-width="4"/><path class="nt-luce' + (on ? " on" : "") + '" d="M' + x + " " + (y + 9) + 'c6 4 6 12 0 17c-6 -5 -6 -13 0 -17Z"/>';
      }
    }
    return '<svg viewBox="0 0 358 ' + (file * 34) + '" role="img" aria-label="' + Math.min(fatte, n) + " serie concluse su " + n + '">' + g + "</svg>";
  }

  // Fiocco del recupero: i sei rami si sciolgono uno alla volta.
  const FIOCCO = '<svg class="nt-fiocco" viewBox="0 0 52 52" aria-hidden="true">' + [0, 60, 120, 180, 240, 300].map((a) => '<g transform="rotate(' + a + ' 26 26)"><path d="M26 26V5M26 13l-6 -5M26 13l6 -5"/></g>').join("") + "</svg>";
  function rami(percento) { return [0, 1, 2, 3, 4, 5].map((i) => n1(Math.max(0.18, Math.min(1, (percento / 100 * 6) - (5 - i)))) ); }

  function fraseFine(fatte, totale) {
    if (!totale || fatte > totale) return "";
    return fatte === totale ? "Settimana completa: tutte le luci accese" : fatte + (fatte === 1 ? " seduta" : " sedute") + " su " + totale + ": una finestra in più accesa";
  }

  function nevica(phone, si) {
    let el = phone.querySelector(":scope > .nt-neve");
    if (!si) { el?.remove(); return; }
    if (el) return;
    el = win.document.createElement("div"); el.className = "nt-neve"; el.setAttribute("aria-hidden", "true");
    // Posizioni fisse ma sparse: 18 fiocchi, animati solo con transform per non pesare sulla batteria.
    el.innerHTML = Array.from({ length: 18 }, (_, i) => '<i style="left:' + (i * 53 + 7) % 100 + "%;--g:" + [3, 4, 5, 6][i % 4] + "px;--d:" + (11 + (i * 5) % 9) + "s;--r:-" + (i * 37) % 20 + "s;--o:" + (0.3 + (i % 4) * 0.1).toFixed(2) + '"></i>').join("");
    phone.prepend(el);
  }

  return { provaTema, dispositivoPT, ACCENTO, BARRA, stagione, corrente, scena, luci, FIOCCO, rami, fraseFine, nevica };
});
