// Quando il PT ripubblica la stessa scheda con una correzione, la versione cambia ma il lavoro del cliente deve restare:
// sedute già concluse, seduta in corso, note e valutazione. Stessa scheda = stesso nome e stessa data d'inizio.
// Qui c'è anche la riparazione dei carichi salvati male fino al 21/12/2026 («41,25» diventato 41 + «41 / 25»).
(function (root) {
  "use strict";
  var pulito = function (v) { return String(v == null ? "" : v).trim().toLocaleLowerCase("it"); };
  var settimane = function (p) { return p && Array.isArray(p.settimane) ? p.settimane : []; };
  function inizio(p) { return String((settimane(p)[0] || {}).dal || (p && p.dal) || ""); }
  function stessaScheda(a, b) { return !!a && !!b && !!settimane(a).length && !!settimane(b).length && !!pulito(a.nome) && pulito(a.nome) === pulito(b.nome) && inizio(a) === inizio(b); }
  function giorniDi(w) { return w && Array.isArray(w.giorni) ? w.giorni : []; }

  // Posizione del giorno nella settimana corretta: si segue il titolo, perché i giorni possono essere stati spostati.
  function posizioneGiorno(week, giorno, titolo) {
    var g = giorniDi(week), t = pulito(titolo), uguali = [];
    if (!t) return g[giorno] ? giorno : -1;
    if (g[giorno] && pulito(g[giorno].titolo) === t) return giorno;
    g.forEach(function (x, i) { if (pulito(x.titolo) === t) uguali.push(i); });
    if (uguali.length === 1) return uguali[0];
    return g[giorno] ? giorno : -1;     // giorno rinominato: resta al suo posto
  }

  // Sedute della stessa scheda fatte con una versione precedente → versione attuale. Restituisce {sessioni, cambiate}.
  function allineaSedute(sessioni, programma, versione) {
    var cambiate = 0, dal = inizio(programma), da = dal ? new Date(dal + "T00:00:00").getTime() : NaN;
    if (!versione || !settimane(programma).length || !pulito(programma.nome)) return { sessioni: sessioni, cambiate: 0 };
    var out = (sessioni || []).map(function (x) {
      if (!x || x.importata || !x.programVersionId || x.programVersionId === versione || (x.versioni || []).indexOf(versione) >= 0 || pulito(x.prog) !== pulito(programma.nome)) return x;
      if (!(x.schedaDal ? x.schedaDal === dal : Number(x.ts) >= da)) return x;
      var week = settimane(programma).find(function (w) { return w.n === x.settimana; });
      if (!week) return x;
      var g = posizioneGiorno(week, x.giorno, x.titolo);
      if (g < 0) return x;
      cambiate++;
      return Object.assign({}, x, { programVersionId: versione, giorno: g, versioni: (x.versioni || []).concat(x.programVersionId).filter(function (v, i, a) { return a.indexOf(v) === i; }) });
    });
    return { sessioni: cambiate ? out : sessioni, cambiate: cambiate };
  }

  // Seduta in corso (serie già scritte) e note dalla versione vecchia alla nuova, seguendo giorni ed esercizi per nome.
  function migraInCorso(d, vecchia, vv, nuova, vn, chiave) {
    if (!vv || !vn || vv === vn || !stessaScheda(vecchia, nuova)) return d;
    var nome = chiave || pulito, stato = Object.assign({}, d.statoSett), note = Object.assign({}, d.noteSessione), ultima = d.ultimaSeduta;
    settimane(vecchia).forEach(function (wv, i) {
      var j = settimane(nuova).findIndex(function (w) { return w.n === wv.n; }); if (j < 0) return;
      var wn = settimane(nuova)[j], da = stato["v:" + vv + ":" + i], kn = "v:" + vn + ":" + j, a = Object.assign({}, stato[kn]);
      giorniDi(wv).forEach(function (gv, g) {
        var h = posizioneGiorno(wn, g, gv.titolo); if (h < 0) return;
        if (da && da[g] && !a[h]) {
          var usati = {}, giorno = {};
          (gv.esercizi || []).forEach(function (ev, e) {
            if (!da[g][e]) return;
            var f = (giorniDi(wn)[h].esercizi || []).findIndex(function (en, k) { return !usati[k] && nome(en.nome) === nome(ev.nome); });
            if (f >= 0) { usati[f] = true; giorno[f] = da[g][e]; }
          });
          a[h] = giorno;
        }
        var nv = "v:" + vv + ":" + wv.n + "-" + g, nn = "v:" + vn + ":" + wn.n + "-" + h;
        if (note[nv] && !note[nn]) note[nn] = note[nv];
        if (ultima && ultima.v === vv && ultima.w === i && ultima.i === g) ultima = { w: j, i: h, v: vn };
      });
      if (Object.keys(a).length) stato[kn] = a;
    });
    return Object.assign({}, d, { statoSett: stato, noteSessione: note, ultimaSeduta: ultima });
  }

  // «41,25» salvato come 41 kg + «41 / 25»: una sola serie di ripetizioni e nessun blocco = era un decimale.
  function carichiSanati(st) {
    var m = st && !st.repsTesto && !(st.blocchi || []).length && String(st.kgTesto || "").match(/^(\d+) \/ (25|50|75)$/);
    if (!m || Number(m[1]) !== Number(st.kg) || Number(m[2]) >= Number(m[1])) return st;
    var r = Object.assign({}, st, { kg: Number(m[1] + "." + m[2]) }); delete r.kgTesto; return r;
  }
  function sanaSedute(sessioni) {
    var cambiate = 0;
    var out = (sessioni || []).map(function (x) {
      var tocca = false, es = (x && Array.isArray(x.esercizi) ? x.esercizi : []).map(function (e) {
        if (!e || !Array.isArray(e.sets)) return e;
        var sets = e.sets.map(function (st) { var n = carichiSanati(st); if (n !== st) tocca = true; return n; });
        return tocca ? Object.assign({}, e, { sets: sets }) : e;
      });
      if (!tocca) return x;
      cambiate++; return Object.assign({}, x, { esercizi: es });
    });
    return { sessioni: cambiate ? out : sessioni, cambiate: cambiate };
  }

  root.allineaScheda = { stessaScheda: stessaScheda, allineaSedute: allineaSedute, migraInCorso: migraInCorso, carichiSanati: carichiSanati, sanaSedute: sanaSedute };
  if (typeof module !== "undefined" && module.exports) module.exports = root.allineaScheda;
})(typeof globalThis !== "undefined" ? globalThis : this);
