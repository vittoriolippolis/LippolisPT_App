// Legge dalla nota del coach come vanno impostati i carichi serie per serie. LE NOTE VENGONO PRIMA DEL METODO:
// se la nota dice qualcosa sulle serie, l'app suggerisce quello; se non dice nulla, vale la progressione classica.
//
// Ruoli per serie (indice 0 = prima serie):
//   B  carico base: quello della prima serie della volta scorsa («di misura», «carico che conosci», «torna alla base»,
//      «con il carico della prima serie», «resta sul base»)
//   I  carico che sale («sali di uno scatto», «aumenta il peso», «carico aumentato», «sale la seconda»)
//   N  carico nuovo già raggiunto («sul carico nuovo», «tutte le serie al carico nuovo, prima compresa»)
//   K  stesso carico della volta scorsa per quella serie (top set / back-off «resta», ripetizioni al posto del carico)
//   U  quella serie sale di uno scatto rispetto alla volta scorsa (top set / back-off «sale»)
// Restituisce null se la nota non parla di come impostare i carichi.
(function (root) {
  "use strict";
  var ORD = { prima: 1, seconda: 2, terza: 3, quarta: 4, quinta: 5, sesta: 6 };
  var ORD_RX = "prima|seconda|terza|quarta|quinta|sesta|ultima|altre";
  var RX_ISOLAMENTO = /curl|extension|estension|alzat|\bcroc[ei]|push ?down|pushdown|french|kick ?back|abdutt|addutt|abductor|adductor|calf|polpacc|pectoral|peck|butterfly|\bfly\b|pullover|crunch|shrug|scrollat|face ?pull|iperestension|hyperextension|leg curl|aperture|reverse/i;
  var RX_INC = /\bsal[ei]\b|\bsalire\b|\bscatto\b|\baument\w*|\bin più\b/g;
  var RX_NEW = /carico nuovo|nuovo carico|\bal nuovo\b|\bsul nuovo\b/g;
  var RX_BASE = /\bbase\b|\bmisura\b|\bconosci\b|avvicinamento|volta scorsa|\brest(?:a|ano)\b|\btorn(?:a|ano|i)\b|dov'era|dove (?:sono|sei|era)|\bferm[oa]\b/g;

  function pulisci(t) {
    return String(t || "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  }
  function frasi(t) { return pulisci(t).split(/(?<=[.!?])\s+/).filter(Boolean); }
  function isolamento(nome) { return RX_ISOLAMENTO.test(String(nome || "")); }

  // Frase che parla di altri esercizi o di un'altra categoria: non vale per questo esercizio.
  function fuoriAmbito(f, nome) {
    var t = f.toLowerCase(), iso = isolamento(nome);
    if (/^se\b/.test(t)) return true;                              // condizionali: «Se oggi il carico non sale…»
    if (/^sui multiarticolari\b/.test(t)) return iso;
    if (/^sugli isolamenti\b/.test(t)) return !iso;
    if (/^sugli altri esercizi\b/.test(t)) return true;
    var m = t.match(/^(?:sul|sullo|sulla|sulle|sugli|sui|nel|nella|nelle|negli)\s+(?:l')?([a-zà-ù' -]{3,40}?)(?:\s+(?:il|la|lo|le|i|gli|chiudi|torna|compare|entra|va|resta|sale)\b|[,:])/);
    if (m && !new RegExp("^(?:" + ORD_RX + ")\\b").test(m[1])) {
      var parole = m[1].split(/[\s']+/).filter(function (p) { return p.length > 3; });
      var n = String(nome || "").toLowerCase();
      if (/madre/.test(m[1])) return false;
      return !parole.some(function (p) { return n.indexOf(p.slice(0, Math.max(4, p.length - 2))) >= 0; });
    }
    return false;
  }

  function preparaFrase(f, n) {
    var t = " " + f.toLowerCase() + " ";
    t = t.replace(/il carico che hai (?:chiuso|consolidato)[^,.;:]*?(?:diventa|è)\s+(?:la tua |il tuo )?(?:nuov[oa] )?base(?: e)?/g, " ")
      .replace(/il carico che hai toccato sulla seconda(?: serie)?/g, " il carico nuovo ")
      .replace(/nuov[oa] base/g, " base ")
      .replace(/(?:carico|peso) della prima(?: serie)?/g, " base ")
      .replace(/prima compresa|dalla prima all'ultima|su ogni serie|\bogni serie\b/g, " tutte le serie ")
      .replace(/\b(?:due|tre|quattro|cinque|sei) serie\b(?=[^,.;:]*?(?:carico nuovo|aumentat))/g, " tutte le serie ")
      .replace(/\bultima\b(?! serie)/g, " ")
      .replace(/\bprime\b/g, " ");
    // «dalla seconda (serie) in poi / all'ultima / alla quarta» → elenco esplicito
    t = t.replace(/dalla (prima|seconda|terza|quarta)(?: serie)? (?:in poi|all'ultima|alla (seconda|terza|quarta|quinta|sesta)(?: serie)?)/g, function (_, a, b) {
      var da = ORD[a], a2 = b ? ORD[b] : n, out = [];
      for (var k = da; k <= a2; k++) out.push(Object.keys(ORD)[k - 1]);
      return " " + out.join(" e ") + " serie ";
    });
    // «anche sulla terza» → la seconda e la terza (la seconda è sottintesa)
    t = t.replace(/anche (?:sulla |la |sulle |su )?(terza|quarta|quinta)(?: serie)?/g, function (_, a) {
      var out = [];
      for (var k = 2; k <= ORD[a]; k++) out.push(Object.keys(ORD)[k - 1]);
      return " " + out.join(" e ") + " serie ";
    });
    return t;
  }

  function trova(rx, s) { var out = [], m; rx.lastIndex = 0; while ((m = rx.exec(s))) out.push({ i: m.index, j: m.index + m[0].length }); return out; }
  function vicino(gruppo, cand) {
    var best = null;
    cand.forEach(function (c) {
      var d = c.i >= gruppo.j ? c.i - gruppo.j : gruppo.i >= c.j ? gruppo.i - c.j + 0.5 : 0;
      if (!best || d < best.d) best = { d: d, r: c.r };
    });
    return best && best.d <= 60 ? best.r : null;
  }

  function ruoloClausola(c) {
    var cand = [];
    trova(RX_BASE, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "B" }); });
    trova(RX_NEW, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "N" }); });
    trova(/\b(?:colp[oi]|ripetizion[ei]|rep|reps) in più\b/g, c).forEach(function (x) { cand = cand.filter(function (k) { return !(k.i >= x.i && k.j <= x.j); }); });
    var inc = trova(RX_INC, c).filter(function (x) { return !/\b(?:colp[oi]|ripetizion[ei]|rep|reps) $/.test(c.slice(Math.max(0, x.i - 14), x.i)); });
    // «il carico nuovo sale anche sulla terza»: vale «carico nuovo» (quello già raggiunto), non uno scatto in più.
    if (!cand.some(function (k) { return k.r === "N"; })) inc.forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "I" }); });
    return cand;
  }

  function topBackOff(note) {
    var fr = frasi(note).filter(function (f) { return !/^se\b/i.test(f); }).map(function (f) { return f.toLowerCase().replace(/\sse\s.*$/, ""); });
    var top = null, back = null;
    fr.forEach(function (t) {
      if (/top set e back-? ?off al carico nuovo|nessun aumento/.test(t)) { top = top || "K"; back = back || "K"; }
      if (/sale il top set|top set[^.,;:]*\b(?:sale|scatto)\b/.test(t)) top = "U";
      else if (/top set[^.,;:]*\b(?:resta|fermo)\b/.test(t)) top = "K";
      if (/sale il back-? ?off|back-? ?off[^.,;:]*\b(?:sale|scatto)\b/.test(t)) back = "U";
      else if (/back-? ?off[^.,;:]*\b(?:resta|fermo|dov'era|al carico nuovo)\b/.test(t)) back = "K";
      if (/taratura|trova il carico/.test(t)) { top = top || "K"; back = back || "K"; }
    });
    if (!top && !back) return null;
    var soglia = (pulisci(note).match(/chius\w* a (\d+)/i) || [])[1];
    return { top: top || "K", back: back || "K", soglia: soglia ? +soglia : null };
  }

  // nome: nome dell'esercizio · n: serie di oggi · variabili: ripetizioni diverse per serie (es. top set + back-off)
  function ruoliCarichiDaNota(note, opz) {
    opz = opz || {};
    var n = Math.max(1, Number(opz.n) || 1), nome = opz.nome || "";
    var testo = pulisci(note);
    if (!testo) return null;
    if (/top\s*set|back-?\s*off|bake\s*off/i.test(testo)) {
      var tb = topBackOff(testo);
      if (!tb) return null;
      var r = []; for (var k = 0; k < n; k++) r.push(k === 0 ? tb.top : tb.back);
      return { tipo: "tb", ruoli: r, soglia: tb.soglia, frase: "top set " + (tb.top === "U" ? "sale" : "resta") + ", back-off " + (tb.back === "U" ? "sale" : "resta") };
    }
    var valide = frasi(testo).filter(function (f) { return !fuoriAmbito(f, nome); });
    if (valide.some(function (f) { return /si sale di ripetizioni|non di carico|(?:un|uno|due) colp[oi] in più|una ripetizione in più/i.test(f); }))
      return { tipo: "reps", ruoli: Array(n).fill("K"), frase: "si sale di ripetizioni, non di carico" };
    var ruoli = Array(n).fill(null), tutte = false, usate = [];
    valide.forEach(function (f) {
      var t = preparaFrase(f, n), toccata = false;
      t.split(/[,;:]|\s[—–-]\s/).forEach(function (c) {
        if (/^\s*se\b/.test(c)) return;
        var cand = ruoloClausola(c);
        if (!cand.length) return;
        var rx = new RegExp("\\b(" + ORD_RX + ")\\b(?:\\s+(?:e|ed)\\s+(?:la\\s+)?(?:" + ORD_RX + ")\\b)*|\\btutte\\b", "g"), m;
        while ((m = rx.exec(c))) {
          var g = m[0], gr = { i: m.index, j: m.index + g.length };
          var ruolo = vicino(gr, cand);
          if (!ruolo) continue;
          if (g === "tutte") {
            if (!/serie|carico|peso/.test(c)) continue;
            for (var k = 0; k < n; k++) ruoli[k] = ruolo === "B" ? "B" : "N";
            tutte = ruolo !== "B"; toccata = true; continue;
          }
          g.split(/\s+(?:e|ed)\s+(?:la\s+)?/).forEach(function (o) {
            if (o === "altre") { for (var k2 = 0; k2 < n; k2++) if (ruoli[k2] == null) ruoli[k2] = "B" === ruolo ? "B" : ruolo; toccata = true; return; }
            var idx = o === "ultima" ? n : ORD[o];
            if (idx && idx <= n) { ruoli[idx - 1] = ruolo; toccata = true; }
          });
        }
      });
      if (toccata) usate.push(f);
    });
    if (!ruoli.some(function (x) { return x; })) return null;
    for (var k3 = 0; k3 < n; k3++) if (ruoli[k3] == null) ruoli[k3] = "B";
    var promuovi = /segna\w*\s+come\s+(?:il\s+)?(?:tuo\s+)?(?:nuovo carico|carico nuovo)|diventa\s+il\s+tuo\s+(?:nuovo\s+)?carico\b/i.test(testo);
    return { tipo: "bn", ruoli: ruoli, tutte: tutte, promuovi: promuovi, frase: usate.join(" ") };
  }

  root.ruoliCarichiDaNota = ruoliCarichiDaNota;
  root.esercizioIsolamento = isolamento;
  if (typeof module !== "undefined" && module.exports) module.exports = { ruoliCarichiDaNota: ruoliCarichiDaNota, esercizioIsolamento: isolamento };
})(typeof globalThis !== "undefined" ? globalThis : this);
