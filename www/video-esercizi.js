// Video degli esercizi ospitati su Cloudflare R2 (contenitore lippolis-video).
// Chiave = nome dell'esercizio come nella libreria: maiuscole, accenti e spazi doppi non contano.
// Vale per tutte le schede, anche quelle già pubblicate: l'app cerca il video per nome
// quando l'esercizio non ne ha uno suo. Per aggiungere un video: una riga in VIDEO.
(function () {
  var BASE = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/";
  var VIDEO = {
    "Leg Extension": "esercizi/leg-extension.mp4",
    "Leg Press a 45°": "esercizi/leg-press.mp4",
    "Leg Press a 30°": "esercizi/leg-press.mp4"
  };

  function norm(nome) {
    return String(nome || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  }

  var mappa = {};
  Object.keys(VIDEO).forEach(function (nome) { mappa[norm(nome)] = BASE + VIDEO[nome]; });

  window.videoPerNome = function (nome) { return mappa[norm(nome)] || null; };
  window.videoEserciziElenco = function () { return Object.assign({}, mappa); };
})();
