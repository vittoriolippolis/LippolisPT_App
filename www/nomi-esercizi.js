// Nome «canonico» di un esercizio, per ritrovare lo storico pesi anche quando il nome cambia
// tra una scheda e l'altra: «Hip thrust machine», «Hip Thrust alla macchina» e «Hip thrust al macchinario»
// sono lo stesso esercizio. Non contano maiuscole, accenti, simboli, l'ordine delle parole,
// articoli e preposizioni (al, alla, con, da…), né i sinonimi qui sotto (macchina = machine…).
// Numeri e parole che cambiano l'esercizio restano: «Leg press 45» e «Leg press 30» sono diversi,
// come «Croci ai cavi» e «Croci ai cavi alti».
// Per due nomi che la regola non unisce: una riga in ALIAS ("nome" → "nome a cui collegarlo").
(function (root) {
  var PAROLE_VUOTE = {};
  ("a ad al alla allo ai agli alle il lo la l i gli le un una uno con col da dal dalla dai " +
    "di del della dello dei degli delle in nel nella su sul sulla sui per e ed gradi grado the").split(" ")
    .forEach(function (p) { PAROLE_VUOTE[p] = 1; });

  var SINONIMI = {
    macchina: "machine", macchinario: "machine", macchine: "machine", macchinari: "machine",
    manubrio: "manubri", cavo: "cavi", singola: "singolo", unilaterale: "singolo"
  };

  var ALIAS = {
    // "Nome nella scheda nuova": "Nome nella scheda vecchia",
  };

  function base(nome) {
    return String(nome || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim().split(" ")
      .filter(function (p) { return p && !PAROLE_VUOTE[p]; })
      .map(function (p) { return SINONIMI[p] || p; })
      .sort().join(" ");
  }

  var alias = {};
  Object.keys(ALIAS).forEach(function (k) { alias[base(k)] = base(ALIAS[k]); });

  function chiaveNomeEsercizio(nome) { var k = base(nome); return alias[k] || k; }

  root.chiaveNomeEsercizio = chiaveNomeEsercizio;
  if (typeof module !== "undefined" && module.exports) module.exports = { chiaveNomeEsercizio: chiaveNomeEsercizio };
})(typeof globalThis !== "undefined" ? globalThis : this);
