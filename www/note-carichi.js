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
//   M  il carico più alto già chiuso («con il carico più alto che hai chiuso», «tre serie identiche, stesso carico»)
//   X  oltre il carico più alto fatto finora («il peso più alto che hai mai messo»)
// Altri tipi: perc (percentuale dei carichi abituali) · kg (carico scritto nella nota) · trova (carico da N ripetizioni) ·
// tot (si sale su tutte le serie quando sono tutte chiuse a N ripetizioni).
// Restituisce null se la nota non parla di come impostare i carichi.
(function (root) {
  "use strict";
  var ORD = { prima: 1, seconda: 2, terza: 3, quarta: 4, quinta: 5, sesta: 6 };
  var ORD_RX = "prima|seconda|terza|quarta|quinta|sesta|ultima|altre";
  var RX_ISOLAMENTO = /curl|extension|estension|alzat|\bcroc[ei]|push ?down|pushdown|french|kick ?back|abdutt|addutt|abductor|adductor|calf|polpacc|pectoral|peck|butterfly|\bfly\b|pullover|crunch|shrug|scrollat|face ?pull|iperestension|hyperextension|leg curl|aperture|reverse/i;
  var RX_INC = /\bsal[ei]\b|\bsalire\b|\bscatto\b|\baument\w*|\bin più\b/g;
  var RX_NEW = /carico nuovo|nuovo carico|\bal nuovo\b|\bsul nuovo\b/g;
  var RX_MAX = /§m/g, RX_OLTRE = /§x/g, RX_PIU = /§h/g;
  var RX_TECNICA = /stripping|drop[\s-]?set|interrott|rest[\s-]?pause|\bMI ?\d{2}\b/i;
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
    // Le condizioni («…se la seconda è stata pulita», «…se hai chiuso 12 reps») non assegnano ruoli alle serie.
    t = t.replace(/([^\s:;,.-])\s+se\s[^,;:.]*/g, "$1 ")
      .replace(/(?:il |un |col |al )?(?:carico|peso) più alto (?:che hai|di) mai[^,;:.]*/g, " §x ")
      .replace(/(?:il |col )?(?:carico |peso )?più alto (?:che (?:hai|muovi|controlli|reggi)|dell[ao] volta|del blocco)[^,;:.]*/g, " §m ")
      .replace(/(?:un |uno )?(?:carico|peso) più alto|\bpiù pesant[ei]\b/g, " §h ")
      .replace(/(?:uno|di uno) scatto (?:in più )?(?:sopra|oltre)(?: (?:il|al)(?: tuo)?(?: carico)?(?: base)?)?/g, " al nuovo ")
      .replace(/(?:le )?(?:due |tre )?serie centrali/g, function () { return " " + Object.keys(ORD).slice(1, Math.max(2, n - 1)).join(" e ") + " serie "; })
      .replace(/\buna serie al(?:la)? base\b/g, " prima serie al base ")
      .replace(/\bpoi (?:le altre |altre )?(?:due|tre|quattro|cinque) serie\b/g, " altre serie ")
      .replace(/\b(prima|seconda|terza|quarta|quinta), (?=(?:la )?(?:seconda|terza|quarta|quinta|sesta)\b)/g, "$1 e ");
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
    trova(RX_MAX, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "M" }); });
    trova(RX_OLTRE, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "X" }); });
    trova(RX_PIU, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "H" }); });
    trova(RX_NEW, c).forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "N" }); });
    trova(/\b(?:colp[oi]|ripetizion[ei]|rep|reps) in più\b/g, c).forEach(function (x) { cand = cand.filter(function (k) { return !(k.i >= x.i && k.j <= x.j); }); });
    var inc = trova(RX_INC, c).filter(function (x) { return !/\b(?:colp[oi]|ripetizion[ei]|rep|reps) $/.test(c.slice(Math.max(0, x.i - 14), x.i)); });
    // «il carico nuovo sale anche sulla terza»: vale «carico nuovo» (quello già raggiunto), non uno scatto in più.
    if (!cand.some(function (k) { return k.r === "N"; })) inc.forEach(function (x) { cand.push({ i: x.i, j: x.j, r: "I" }); });
    return cand;
  }

  // Top set e back-off (bake off): il top set si confronta con se stesso, i back-off fanno gruppo a parte.
  function topBackOff(note, nBack) {
    var top = null, back = null, sogliaTop = null, dopo = null;
    var pieno = function (r) { var o = []; for (var k = 0; k < nBack; k++) o.push(r); return o; };
    frasi(note).forEach(function (f) {
      var t = f.toLowerCase().replace(/ba(?:ck|ke)[\s-]*off/g, "backoff");
      if (/^dopo il top set/.test(t) || /(?:niente|nessun|senza) top set/.test(t)) return;
      // «Se hai chiuso 7 reps sali di uno scatto, altrimenti stesso carico» · «se ne avevi già chiuse 7, sali»
      var cond = t.match(/\bse\b[^.;]*?\bchius\w*\s+(?:già\s+)?(\d+)/);
      if (cond && /top set|primo set/.test(t) && /\bsal[ie]\b/.test(t) && !/la volta dopo/.test(t)) { top = "U"; sogliaTop = +cond[1]; }
      // «…chiuse 7 reps nel primo set la volta dopo si sale»: vale dalla seduta dopo.
      var poi = t.match(/\bchi(?:us\w*|ud\w*)\s+(\d+)[^.]*la volta dopo[^.]*\bsal[ei]\b/);
      if (poi) dopo = +poi[1];
      if (/^se\b/.test(t)) return;
      t = t.replace(/\sse\s.*$/, "");
      if (/top set e backoff al carico nuovo|nessun aumento/.test(t)) { top = top || "K"; back = back || pieno("K"); }
      if (/top set e backoff:[^.]*\b(?:conosci|volta scorsa)\b/.test(t)) { top = top || "K"; back = back || pieno("K"); }
      if (/stess[io] caric(?:hi|o) della volta scorsa dalla prima all'ultima/.test(t)) { top = "K"; back = pieno("K"); }
      if (/sale il top set/.test(t)) top = "U";
      if (/sale il backoff/.test(t)) back = pieno("U");
      // Ogni parte della frase vale per l'ultimo nominato: «…nel top set il carico più alto…, bake off con lo stesso peso…»
      var i = t.indexOf("backoff"), j = t.search(/top set|primo set/);
      var pTop = j < 0 ? "" : i < 0 ? t : i > j ? t.slice(0, i) : t.slice(j), pBack = i < 0 ? "" : i > j ? t.slice(i) : t.slice(i, j);
      if (i > 0 && j >= 0 && i > j) { var coda = pTop.match(/[,;]\s*(?:poi\s+)?(?:nel\s+)?(?:due|tre)\s+serie\s+di\s*$/); if (coda) pTop = pTop.slice(0, coda.index); }
      if (pTop && !top) {
        if (/\bsale\b|\bscatto\b/.test(pTop) && !/senza forzare/.test(pTop)) top = "U";
        else if (/più alto/.test(pTop)) top = "M";
        else if (/\bresta\b|\bfermo\b|volta scorsa|stesso (?:carico|peso)|conosci/.test(pTop)) top = "K";
      }
      if (j < 0 && i < 0 && /stesso carico della volta scorsa nel/.test(t)) top = top || "K";
      if (pBack && !back) {
        if (/aumenta la seconda|seconda(?: serie)? (?:\w+ )?più pesante/.test(pBack)) { back = pieno("B"); if (nBack > 1) back[1] = "I"; else back[0] = "U"; }
        else if (/stesso peso|stesso carico|identich|più alto|che reggi/.test(pBack)) back = pieno("M");
        else if (/\bsale\b|\bscatto\b/.test(pBack)) back = pieno("U");
        else if (/\bresta\b|\bfermo\b|dov'era|al carico nuovo|volta scorsa|punta alle/.test(pBack)) back = pieno("K");
      }
      if (/taratura|trova il carico/.test(t)) { top = top || "K"; back = back || pieno("K"); }
    });
    if (!top && !back) return null;
    var soglia = sogliaTop || +((pulisci(note).match(/chius\w* a (\d+)/i) || [])[1] || 0) || null;
    return { top: top || "K", back: back || pieno("K"), soglia: soglia, dopo: dopo };
  }
  var NOMI_TB = { U: "sale", K: "resta", M: "al carico più alto che hai chiuso" };

  // Indicazioni che valgono per tutte le serie insieme, senza nominarle una per una.
  function indicazioneUnica(valide, n) {
    var out = null;
    valide.forEach(function (f) {
      if (out) return;
      var t = f.toLowerCase(), m;
      var insieme = /\b(?:tutte|entrambe|due|tre|quattro|cinque) (?:e (?:due|tre|quattro|cinque) )?(?:le )?serie\b|\bogni serie\b|dalla prima all(?:'ultima|a \w+)|^stess[oi] |^serie dritte/.test(t);
      if ((m = t.match(/chius\w* (\d+) (?:reps?|colpi|ripetizioni) in tutte[^.]*la volta dopo[^.]*\b(?:sale|sali|aument\w*)/))) out = { tipo: "tot", r: "K", soglia: +m[1], frase: f };
      else if ((m = t.match(/(?:trova|riparti d|parti d|^carico d)[^.]*?(\d+)(?:\s*-\s*(\d+)| (?:e|a) (\d+))?\s*(?:reps?|colpi|ripetizioni|rm)\b/))) out = { tipo: "trova", r: "K", reps: +(m[2] || m[3] || m[1]), frase: f };
      else if (/\b(?:prima|seconda|terza|quarta|quinta)\b/.test(t.replace(/dalla prima all(?:'ultima|a \w+)/, ""))) return;
      else if (/serie dritte al carico nuovo/.test(t)) out = { tipo: "bn", r: "N", tutte: true, frase: f };
      else if (/più alto (?:che (?:hai|reggi|muovi)|del blocco)/.test(t)) out = { tipo: "bn", r: "M", frase: f };
      else if (/un po' più pesanti/.test(t)) out = { tipo: "uni", r: "U", frase: f };
      else if (insieme && /al nuovo|scatto (?:in più )?(?:sopra|oltre)/.test(t)) out = { tipo: "bn", r: "N", sopra: true, frase: f };
      else if (/scatto/.test(t)) return;
      else if (/(?:stess[oi] )?(?:caric(?:o|hi)|peso) della volta scorsa/.test(t)) out = { tipo: "uni", r: "K", frase: f };
      else if (insieme && /identich|stesso (?:carico|peso)/.test(t)) out = { tipo: "bn", r: "M", frase: f };
      else if (insieme && /(?:carico|peso) che gestisci/.test(t)) out = { tipo: "uni", r: "K", frase: f };
    });
    if (!out) return null;
    out.ruoli = Array(n).fill(out.r); delete out.r;
    return out;
  }

  // nome: nome dell'esercizio · n: serie di oggi · variabili: ripetizioni diverse per serie (es. top set + back-off)
  function ruoliCarichiDaNota(note, opz) {
    opz = opz || {};
    var n = Math.max(1, Number(opz.n) || 1), nome = opz.nome || "";
    var testo = pulisci(note);
    if (!testo) return null;
    var m0 = testo.match(/(\d{2})\s*% (?:dei|del) (?:tuoi |tuo )?caric/i);
    if (m0 && +m0[1] >= 40 && +m0[1] < 100) return { tipo: "perc", perc: +m0[1] / 100, ruoli: Array(n).fill("K"), frase: m0[1] + "% dei carichi abituali" };
    m0 = testo.match(/carico di lavoro:?\s*(\d+(?:[.,]\d+)?)\s*kg/i);
    if (m0) return { tipo: "kg", kg: Number(m0[1].replace(",", ".")), ruoli: Array(n).fill("K"), frase: "carico di lavoro " + m0[1].replace(".", ",") + " kg" };
    if (/top\s*set|back-?\s*off|bake\s*off/i.test(testo) && !/(?:niente|nessun|senza)\s+top\s*set/i.test(testo)) {
      var tb = topBackOff(testo, Math.max(0, n - 1));
      if (!tb) return null;
      var bk = tb.back.join("");
      return { tipo: "tb", ruoli: [tb.top].concat(tb.back).slice(0, n), soglia: tb.soglia, dopo: tb.dopo,
        frase: "top set " + NOMI_TB[tb.top] + (tb.top === "U" && tb.soglia ? " se hai chiuso " + tb.soglia + " reps" : "") + ", back-off " + (/^BI/.test(bk) ? "col carico della volta scorsa, poi più pesante" : /^M/.test(bk) ? "allo stesso carico, il più alto che hai chiuso" : NOMI_TB[tb.back[0]] || "resta") };
    }
    var valide = frasi(testo).filter(function (f) { return !fuoriAmbito(f, nome) && !(RX_TECNICA.test(f) && !/\b(?:nessun|niente|senza)/i.test(f)); });
    if (valide.some(function (f) { return /si sale di ripetizioni|non di carico|(?:un|uno|due) colp[oi] in più|una ripetizione in più/i.test(f); }))
      return { tipo: "reps", ruoli: Array(n).fill("K"), frase: "si sale di ripetizioni, non di carico" };
    var ruoli = Array(n).fill(null), tutte = false, usate = [], conOrdinali = false, sopra = false, condiz = [], sogliaSale = null;
    valide.forEach(function (f) {
      var t = preparaFrase(f, n), toccata = false, fl = f.toLowerCase(), mc;
      if (/scatto (?:in più )?(?:sopra|oltre)/.test(fl)) sopra = true;
      if ((mc = fl.match(/\b(terza|quarta)\b[^,;.]*\bse (?:la |il |regge|tiene)/))) condiz.push(ORD[mc[1]] - 1);
      if ((mc = fl.match(/aument\w* se hai chiuso (\d+)/))) sogliaSale = +mc[1];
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
            for (var k = 0; k < n; k++) ruoli[k] = ruolo === "B" || ruolo === "M" ? ruolo : "N";
            tutte = ruolo !== "B"; toccata = true; continue;
          }
          g.split(/\s+(?:e|ed)\s+(?:la\s+)?/).forEach(function (o) {
            conOrdinali = true;
            if (o === "altre") { for (var k2 = 0; k2 < n; k2++) if (ruoli[k2] == null) ruoli[k2] = "B" === ruolo ? "B" : ruolo; toccata = true; return; }
            var idx = o === "ultima" ? n : ORD[o];
            // «seconda più pesante» = sale; «seconda e terza più pesanti» = al carico nuovo già raggiunto.
            if (idx && idx <= n) { ruoli[idx - 1] = ruolo !== "H" ? ruolo : / e /.test(g) ? "N" : "I"; toccata = true; }
          });
        }
      });
      // «Solo la prima resta alla base»: tutte le altre sono al carico nuovo.
      if (/\bsolo la prima\b[^.;:]*\bbase\b/.test(fl)) { ruoli[0] = "B"; for (var q = 1; q < n; q++) if (ruoli[q] == null) ruoli[q] = "N"; conOrdinali = toccata = true; }
      if (toccata) usate.push(f);
    });
    if (!conOrdinali && !tutte) {
      var unica = indicazioneUnica(valide, n);
      if (unica) return unica;
    }
    if (!ruoli.some(function (x) { return x; })) return null;
    for (var k3 = 0; k3 < n; k3++) if (ruoli[k3] == null) ruoli[k3] = "B";
    var promuovi = /segna\w*\s+come\s+(?:il\s+)?(?:tuo\s+)?(?:nuovo carico|carico nuovo)|diventa\s+il\s+tuo\s+(?:nuovo\s+)?carico\b/i.test(testo);
    return { tipo: "bn", ruoli: ruoli, tutte: tutte && !sopra, promuovi: promuovi, condiz: condiz, sogliaSale: sogliaSale, frase: usate.join(" ") };
  }

  // «più alto»: il carico si cerca in tutte le sedute della scheda, non solo nell'ultima.
  function leggiNota(note, opz) {
    var r = ruoliCarichiDaNota(note, opz);
    if (r) r.finora = r.ruoli.indexOf("M") >= 0 && /più alto/i.test(pulisci(note));
    return r;
  }
  root.ruoliCarichiDaNota = leggiNota;
  root.esercizioIsolamento = isolamento;
  if (typeof module !== "undefined" && module.exports) module.exports = { ruoliCarichiDaNota: leggiNota, esercizioIsolamento: isolamento };
})(typeof globalThis !== "undefined" ? globalThis : this);
