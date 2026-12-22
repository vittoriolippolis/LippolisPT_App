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
  // Lucine colorate: un punto chiaro con il suo alone. L'alone è una sfumatura, non un filtro: costa poco anche su telefoni vecchi.
  const COLORI = { r: "#FF5A5F", o: LUCE, v: "#4FD08A", g: ACCENTO }, GIRO = "rovg";
  let serie = 0;
  const aloni = (id) => "<defs>" + Object.entries(COLORI).map(([k, c]) => '<radialGradient id="' + id + k + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".95"/><stop offset=".35" stop-color="' + c + '" stop-opacity=".38"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>').join("") + "</defs>";
  const lucina = (id, k, x, y, r) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r * 4.6) + '" fill="url(#' + id + k + ')"/><circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" fill="' + COLORI[k] + '"/><circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r * 0.45) + '" fill="#fff" fill-opacity=".85"/>';
  // Due strati alternati che si accendono e spengono a turno: si anima solo l'opacità dell'intero strato.
  function strati(vb, id, punti) {
    return ["a", "b"].map((q, i) => '<svg class="nt-lum nt-lum-' + q + '" viewBox="' + vb + '" aria-hidden="true">' + aloni(id + q) + punti.filter((_, k) => k % 2 === i).map(([x, y, r, k]) => lucina(id + q, k, x, y, r)).join("") + "</svg>").join("");
  }
  function stella(x, y, r) {
    let d = ""; for (let k = 0; k < 10; k++) { const q = k % 2 ? r * 0.42 : r; d += (k ? "L" : "M") + n1(x + q * Math.sin(k * Math.PI / 5)) + " " + n1(y - q * Math.cos(k * Math.PI / 5)); }
    return d + "Z";
  }
  // Abete a tre piani con la neve sui rami; restituisce anche i punti dove appendere le luci.
  function abete(x, y, s) {
    const piani = [[62, 38, 11], [47, 20, 16], [29, 0, 21]]; let g = '<path d="M' + n1(x - 3 * s) + " " + n1(y) + "h" + n1(6 * s) + "v" + n1(5 * s) + "h" + n1(-6 * s) + 'Z" fill="#3A2A22"/>';
    for (const [cima, piede, m] of piani.slice().reverse()) {
      const a = y - cima * s, b = y - piede * s, w = m * s, t = cima > 60 ? 0.5 : 0.72, yy = a + (b - a) * t, ww = w * t;
      g += '<path d="M' + n1(x - w) + " " + n1(b) + "Q" + n1(x) + " " + n1(b + 5 * s) + " " + n1(x + w) + " " + n1(b) + "L" + n1(x) + " " + n1(a) + 'Z" fill="#1C5747"/><path d="M' + n1(x - ww) + " " + n1(yy) + "L" + n1(x) + " " + n1(a) + "L" + n1(x + ww) + " " + n1(yy) + "q" + n1(-ww / 2) + " " + n1(-4 * s) + " " + n1(-ww) + " " + n1(1.5 * s) + "q" + n1(-ww / 2) + " " + n1(-5 * s) + " " + n1(-ww) + " " + n1(-1.5 * s) + 'Z" fill="' + NEVE + '"/>';
    }
    const p = [[-12, 5], [-1, 9], [11, 5], [-9, 24], [2, 27], [9, 23], [-4, 43], [5, 42]].map(([dx, dy], i) => [x + dx * s, y - dy * s, 1.7, GIRO[i % 4]]);
    return { g, p };
  }
  function pacco(x, y, w, h, colore, nastro) {
    return '<rect x="' + x + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" rx="1.5" fill="' + colore + '"/><path d="M' + (x + w / 2) + " " + (y - h) + "v" + h + "M" + x + " " + (y - h * 0.55) + "h" + w + "M" + (x + w / 2) + " " + (y - h) + "c-7 -8 -9 0 0 0c9 0 7 -8 0 0" + '" fill="none" stroke="' + nastro + '" stroke-width="2"/>';
  }
  // Pupazzo di neve con il bilanciere sopra la testa.
  function pupazzo(x, y) {
    return '<path d="M' + (x - 9) + " " + (y - 24) + "L" + (x - 15) + " " + (y - 47) + "M" + (x + 9) + " " + (y - 24) + "L" + (x + 15) + " " + (y - 47) + '" stroke="#7A5A45" stroke-width="2.2" stroke-linecap="round"/>'
      + '<path d="M' + (x - 25) + " " + (y - 48) + 'h50" stroke="#C9D8DE" stroke-width="2.4" stroke-linecap="round"/><path d="M' + (x - 21) + " " + (y - 56) + "v16M" + (x + 21) + " " + (y - 56) + 'v16" stroke="#D3323F" stroke-width="5" stroke-linecap="round"/>'
      + '<circle cx="' + x + '" cy="' + (y - 9) + '" r="14" fill="' + NEVE + '"/><circle cx="' + x + '" cy="' + (y - 27) + '" r="9.5" fill="' + NEVE + '"/>'
      + '<path d="M' + (x - 9) + " " + (y - 19.5) + "q9 5 18 0l1 4q-10 5 -20 0ZM" + (x + 3) + " " + (y - 17) + 'l5 11h-5l-3 -10Z" fill="#D3323F"/><circle cx="' + (x - 3) + '" cy="' + (y - 29) + '" r="1.3" fill="' + NOTTE + '"/><circle cx="' + (x + 3.5) + '" cy="' + (y - 29) + '" r="1.3" fill="' + NOTTE + '"/><path d="M' + x + " " + (y - 27) + 'l8 1.5l-8 1.5Z" fill="#FF9340"/><circle cx="' + x + '" cy="' + (y - 9) + '" r="1.3" fill="' + NOTTE + '"/>';
  }
  const fiocchi = (n, base) => Array.from({ length: n }, (_, i) => '<i class="' + (i % 4 === 3 ? "f" : "") + '" style="left:' + (i * 53 + 7) % 100 + "%;--y:" + (i * 37 + 11) % 97 + "%;--g:" + (base + [0, 1, 2, 5][i % 4]) + "px;--d:" + (9 + (i * 5) % 8) + "s;--r:-" + (i * 37) % 17 + "s;--o:" + (0.5 + (i % 4) * 0.13).toFixed(2) + '"></i>').join("");

  // Palestra sotto la neve: una finestra per ogni seduta della settimana.
  function scena(totale, accese, nuova) {
    const n = Math.max(1, Math.min(7, Number(totale) || 1)), on = Math.max(0, Math.min(n, Number(accese) || 0)), tutte = on === n;
    const passo = n <= 4 ? 37 : 32, larga = Math.max(118, n * passo + 16), x0 = 330 - larga, tetto = 74, c = x0 + larga / 2, base = 158;
    const id = "nt" + (++serie) + "-", vb = "0 -6 358 190", inizio = c - (n * passo - (passo - 28)) / 2;
    let g = aloni(id), punti = [];
    for (const [x, y, r] of [[150, 14, 1], [186, 40, 0.8], [214, 8, 1.1], [252, 2, 0.8], [282, 30, 1], [340, 58, 0.9], [118, 46, 0.8], [348, 6, 0.8]]) g += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity=".75"/>';
    if (!tutte) g += '<circle cx="316" cy="26" r="13" fill="' + NEVE + '"/><circle cx="321.5" cy="22" r="11.5" fill="#16303F"/>';
    g += '<path d="M-400 128Q-100 96 30 122T200 112T358 96T800 120V220H-400Z" fill="#24485A"/>';
    const lontano = abete(x0 - 84, 154, 0.62), vicino = abete(x0 - 34, 160, 1.16);
    if (x0 - 84 > 12) g += lontano.g;
    // casa, camino, tetto innevato
    g += '<path d="M' + (x0 + 20) + " " + (tetto - 34) + 'h15v32h-15Z" fill="#7C2B33"/><path d="M' + (x0 + 17) + " " + (tetto - 34) + 'q0 -6 7 -5q8 -3 11 1q4 0 3 4Z" fill="' + NEVE + '"/>';
    g += '<path d="M' + x0 + " " + tetto + "h" + larga + "V" + (base + 14) + "H" + x0 + "ZM" + (x0 - 10) + " " + (tetto + 3) + "L" + c + " " + (tetto - 42) + "L" + (x0 + larga + 10) + " " + (tetto + 3) + 'Z" fill="#4A2A2C"/>';
    g += '<path d="M' + x0 + " " + (tetto + 63) + "h" + larga + "M" + x0 + " " + (tetto + 73) + "h" + larga + "M" + x0 + " " + (tetto + 83) + "h" + larga + '" stroke="#3B2023" stroke-width="1.5"/>';
    g += '<path d="M' + (x0 - 13) + " " + (tetto + 3) + "L" + c + " " + (tetto - 48) + "L" + (x0 + larga + 13) + " " + (tetto + 3) + "q2 8 -7 7q-7 6 -14 -2L" + c + " " + (tetto - 32) + "L" + (x0 + 9) + " " + (tetto + 7) + "q-7 7 -14 2q-10 2 -8 -6Z" + '" fill="' + NEVE + '"/>';
    // ghirlanda con il manubrio dentro
    g += '<circle cx="' + c + '" cy="' + (tetto - 5) + '" r="14" fill="#2A1518" stroke="#2E8B62" stroke-width="5"/><circle cx="' + c + '" cy="' + (tetto - 5) + '" r="14" fill="none" stroke="#46B482" stroke-width="5" stroke-dasharray="3 5"/>';
    g += '<path d="M' + (c - 7.5) + " " + (tetto - 7.5) + "v5M" + (c - 4.2) + " " + (tetto - 9.5) + "v9M" + (c + 4.2) + " " + (tetto - 9.5) + "v9M" + (c + 7.5) + " " + (tetto - 7.5) + "v5M" + (c - 4.2) + " " + (tetto - 5) + 'h8.4" fill="none" stroke="' + ACCENTO + '" stroke-width="2.2" stroke-linecap="round"/>';
    g += '<path d="M' + c + " " + (tetto + 8) + "l-7 -4v8ZM" + c + " " + (tetto + 8) + 'l7 -4v8Z" fill="#E23B48"/><circle cx="' + c + '" cy="' + (tetto + 8) + '" r="2" fill="#FF7A80"/>';
    for (let i = 0; i < n; i++) {
      const x = n1(inizio + i * passo), accesa = i < on, ora = nuova && i === on - 1 ? " nuova" : "";
      if (accesa) g += '<ellipse class="nt-alone' + ora + '" cx="' + (x + 14) + '" cy="' + (tetto + 36) + '" rx="34" ry="38" fill="url(#' + id + 'o)" fill-opacity=".75"/>';
      g += '<rect class="nt-fin' + (accesa ? " on" : "") + ora + '" x="' + x + '" y="' + (tetto + 18) + '" width="28" height="35" rx="2" fill="' + (accesa ? LUCE : SPENTA) + '"/><path d="M' + (x + 14) + " " + (tetto + 18) + "v35M" + x + " " + (tetto + 35) + 'h28" stroke="#2A1518" stroke-width="2.5"/><path d="M' + (x - 3) + " " + (tetto + 55) + "q2 -6 9 -5q8 -3 14 0q9 -2 11 5Z" + '" fill="' + NEVE + '"/>';
    }
    if (tutte) g += '<circle cx="' + c + '" cy="11" r="34" fill="url(#' + id + 'o)"/><path class="nt-stella" d="' + stella(c, 11, 15) + '" fill="' + LUCE + '"/>';
    g += '<path d="M-400 158Q-100 176 20 158T200 164T358 154T800 160V260H-400Z" fill="' + NEVE + '"/>';
    for (let i = 0; i < on; i++) g += '<ellipse cx="' + n1(inizio + i * passo + 14) + '" cy="165" rx="24" ry="8" fill="url(#' + id + 'o)" fill-opacity=".8"/>';
    if (x0 > 40) { const s = 1.16; g += vicino.g + '<circle cx="' + (x0 - 34) + '" cy="' + n1(160 - 63 * s) + '" r="15" fill="url(#' + id + 'o)"/><path d="' + stella(x0 - 34, 160 - 63 * s, 6) + '" fill="' + LUCE + '"/>'; punti.push(...vicino.p); }
    if (x0 > 130) g += pupazzo(42, 164);
    g += pacco(x0 - 12, 166, 15, 12, "#D3323F", "#FFE3A3") + pacco(x0 + 5, 167, 11, 9, "#2E8B62", "#F4FAFB");
    // fili di luci lungo le due falde del tetto
    const falda = Math.max(4, Math.round(larga / 24));
    for (const verso of [-1, 1]) for (let i = verso < 0 ? 0 : 1; i <= falda; i++) {
      const t = i / falda; punti.push([c + verso * t * (larga / 2 - 5), tetto - 27 + t * 36 + (i % 2 ? 1.5 : 0), 2.1, GIRO[(i + (verso > 0 ? 0 : 2)) % 4]]);
    }
    return '<div class="nt-scena" role="img" aria-label="Palestra sotto la neve: ' + on + " " + (on === 1 ? "finestra accesa" : "finestre accese") + " su " + n + '"><svg viewBox="' + vb + '" aria-hidden="true">' + g + "</svg>" + strati(vb, id, punti) + '<div class="nt-neve qui" aria-hidden="true">' + fiocchi(14, 3) + "</div></div>";
  }

  // Filo di luci: una per serie, su più file se sono tante. Quelle fatte si accendono con il loro alone.
  function luci(totale, fatte) {
    const n = Math.max(0, Math.min(60, Number(totale) || 0)); if (!n) return "";
    const id = "nt" + (++serie) + "-", file = Math.ceil(n / 15), perFila = Math.ceil(n / file); let g = aloni(id);
    for (let f = 0; f < file; f++) {
      const q = Math.min(perFila, n - f * perFila), w = 358 / perFila, y = 4 + f * 38;
      g += '<path d="M0 ' + y + ("q" + n1(w / 2) + " 11 " + (358 / perFila).toFixed(3) + " 0").repeat(perFila) + '" fill="none" stroke="#5B7685" stroke-width="2"/>';
      for (let i = 0; i < q; i++) {
        const x = n1((i + 0.5) * w), k = f * perFila + i, on = k < fatte, col = GIRO[k % 4];
        if (on) g += '<circle cx="' + x + '" cy="' + (y + 18) + '" r="' + n1(Math.min(18, w * 0.75)) + '" fill="url(#' + id + col + ')"/>';
        g += '<path d="M' + x + " " + (y + 4) + 'v5" stroke="#5B7685" stroke-width="4"/><path class="nt-luce' + (on ? " on" : "") + '"' + (on ? ' style="fill:' + COLORI[col] + ";stroke:" + COLORI[col] + '"' : "") + ' d="M' + x + " " + (y + 9) + 'c6 4 6 12 0 17c-6 -5 -6 -13 0 -17Z"/>';
      }
    }
    return '<svg viewBox="0 0 358 ' + (file * 38) + '" role="img" aria-label="' + Math.min(fatte, n) + " serie concluse su " + n + '">' + g + "</svg>";
  }

  // Filo di luci sotto la barra in alto, in tutte le schermate.
  function filo() {
    const id = "nt" + (++serie) + "-", vb = "0 0 390 30", punti = []; let d = "M-5 1", capi = "";
    for (let i = 0; i < 5; i++) {
      const x = i * 80 - 5; d += "q40 17 80 0";
      for (const t of [0.17, 0.5, 0.83]) { const px = x + 80 * t, py = 1 + 34 * t * (1 - t); capi += "M" + n1(px) + " " + n1(py) + "v4"; punti.push([px, py + 6, 2.6, GIRO[punti.length % 4]]); }
    }
    return '<svg viewBox="' + vb + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="#3F5A68" stroke-width="1.4"/><path d="' + capi + '" stroke="#3F5A68" stroke-width="2.6"/></svg>' + strati(vb, id, punti);
  }

  // Augurio del giorno, con il conto alla rovescia fino a Natale.
  function augurio(data) {
    data = data || new Date(); const m = data.getMonth(), g = data.getDate();
    if (m === 11 && g < 24) return "Mancano " + (25 - g) + " giorni a Natale";
    if (m === 11) return g === 24 ? "Buona Vigilia" : g === 25 ? "Buon Natale" : g === 26 ? "Buon Santo Stefano" : g === 31 ? "Buon ultimo dell'anno" : "Buone feste";
    return m === 0 && g === 1 ? "Buon anno" : m === 0 && g === 6 ? "Buona Epifania" : "Buone feste";
  }

  // Fiocco del recupero: i sei rami si sciolgono uno alla volta.
  const FIOCCO = '<svg class="nt-fiocco" viewBox="0 0 52 52" aria-hidden="true">' + [0, 60, 120, 180, 240, 300].map((a) => '<g transform="rotate(' + a + ' 26 26)"><path d="M26 26V5M26 13l-6 -5M26 13l6 -5"/></g>').join("") + "</svg>";
  function rami(percento) { return [0, 1, 2, 3, 4, 5].map((i) => n1(Math.max(0.18, Math.min(1, (percento / 100 * 6) - (5 - i)))) ); }

  function fraseFine(fatte, totale) {
    if (!totale || fatte > totale) return "";
    return fatte === totale ? "Settimana completa: tutte le luci accese" : fatte + (fatte === 1 ? " seduta" : " sedute") + " su " + totale + ": una finestra in più accesa";
  }

  // Neve dietro le schermate, qualche fiocco davanti, filo di luci sotto la barra e berretto sul logo.
  function nevica(phone, si) {
    phone.querySelectorAll(":scope > .nt-neve, :scope > .nt-filo, .nt-berretto").forEach((el) => { if (!si) el.remove(); });
    if (!si || phone.querySelector(":scope > .nt-neve")) return;
    const nuovo = (cls, html) => { const el = win.document.createElement("div"); el.className = cls; el.setAttribute("aria-hidden", "true"); el.innerHTML = html; return el; };
    phone.prepend(nuovo("nt-neve", fiocchi(26, 4)));
    phone.append(nuovo("nt-neve davanti", fiocchi(7, 3)));
    const barra = phone.querySelector(":scope > .topbar");
    if (!barra) return;
    barra.after(nuovo("nt-filo", [0, 1, 2].map(() => "<div>" + filo() + "</div>").join("")));
    barra.querySelector(".logo")?.append(nuovo("nt-berretto", '<svg viewBox="0 0 40 30"><path d="M5 22C8 8 18 2 27 5C33 7 36 13 36 19C31 14 28 14 28 22Z" fill="#D3323F"/><path d="M27 5C33 7 36 13 36 19C32 15 29 14 28 17Z" fill="#A82330"/><rect x="2" y="19" width="29" height="8" rx="4" fill="#fff"/><circle cx="35.5" cy="20" r="4" fill="#fff"/></svg>'));
  }

  return { provaTema, dispositivoPT, ACCENTO, BARRA, stagione, corrente, scena, luci, filo, augurio, FIOCCO, rami, fraseFine, nevica };
});
