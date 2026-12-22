// Video degli esercizi ospitati su Cloudflare R2 (contenitore lippolis-video).
// Chiave = nome dell'esercizio: maiuscole, accenti, simboli (°) e «a/al/alla/gradi» non contano,
// quindi «Leg Press 45», «Leg press a 45°» e «LEG PRESS A 45 GRADI» trovano lo stesso video.
// Vale per tutte le schede, anche quelle già pubblicate: l'app cerca il video per nome
// quando l'esercizio non ne ha uno suo. Per aggiungere un video: una riga in VIDEO.
(function () {
  var BASE = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/";
  var VIDEO = {
    "Leg Extension": "esercizi/leg-extension.mp4",
    "Leg Press a 45°": "esercizi/leg-press.mp4",
    "Leg Press a 30°": "esercizi/leg-press.mp4",
    "Calf Raises alla Pressa a 45°": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Raises alla Pressa a 30°": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Raises alla Pressa a 60°": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Raises alla Leg Press": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf alla Pressa": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Press": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Press a 45°": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Press a 30°": "esercizi/calf-raises-alla-pressa.mp4",
    "Calf Press a 60°": "esercizi/calf-raises-alla-pressa.mp4",
    "Leg Curl Seduto": "esercizi/leg-curl-seduto.mp4",
    "Leg Curl da Seduto": "esercizi/leg-curl-seduto.mp4",
    "Belt Squat al Macchinario": "esercizi/belt-squat.mp4",
    "Belt Squat": "esercizi/belt-squat.mp4",
    "Belt Squat Machine": "esercizi/belt-squat.mp4",
    "Leg Curl da Seduto con Punte dei Piedi Basse": "esercizi/leg-curl-seduto.mp4",
    "Leg Curl Seduto Punte Basse": "esercizi/leg-curl-seduto.mp4",
    "Pendulum Squat": "esercizi/pendulum-squat.mp4",
    "Pendulum": "esercizi/pendulum-squat.mp4",
    "Adductor Machine": "esercizi/adductor-machine.mp4",
    "Adduttori Macchinario": "esercizi/adductor-machine.mp4",
    "Adduttori": "esercizi/adductor-machine.mp4",
    "Hyperextension": "esercizi/hyperextension.mp4",
    "Hyperextension Machine": "esercizi/hyperextension.mp4",
    "Hyperextension con Disco": "esercizi/hyperextension.mp4",
    "Pendulum Squat Stance Stretta": "esercizi/pendulum-squat.mp4",
    "Pendulum Squat Sumo": "esercizi/pendulum-squat.mp4",
    "Adductor Machine con Busto in Avanti": "esercizi/adductor-machine.mp4",
    "Spinte con Manubri su Panca a 30°": "esercizi/spinte-manubri-panca-30.mp4",
    "Spinte Manubri 30": "esercizi/spinte-manubri-panca-30.mp4",
    "Spinte Panca 30 con Manubri": "esercizi/spinte-manubri-panca-30.mp4",
    "Spinte con Manubri su Panca Inclinata": "esercizi/spinte-manubri-panca-30.mp4",
    "Spinte su Panca Inclinata con Manubri": "esercizi/spinte-manubri-panca-30.mp4",
    "Spinte con Manubri su Panca a 45°": "esercizi/spinte-manubri-panca-30.mp4",
    "Bayesian Curl": "esercizi/bayesian-curl.mp4",
    "Bayesian Curl ai Cavi Bassi": "esercizi/bayesian-curl.mp4",
    "Bayesian Curl Hammer": "esercizi/bayesian-curl.mp4",
    "Curl Machine": "esercizi/curl-bicipiti-al-macchinario.mp4",
    "Curl al Macchinario": "esercizi/curl-bicipiti-al-macchinario.mp4",
    "Curl Bicipiti al Macchinario": "esercizi/curl-bicipiti-al-macchinario.mp4",
    "Curl Panca Scott al Macchinario Presa Neutra": "esercizi/curl-machine.mp4",
    "Peck Back al Macchinario": "esercizi/peck-back.mp4",
    "Peck Back": "esercizi/peck-back.mp4",
    "Peck Back Gomiti Alti": "esercizi/peck-back.mp4",
    "Lateral Raise Machine": "esercizi/lateral-raise-machine.mp4",
    "Alzate Laterali al Macchinario": "esercizi/lateral-raise-machine.mp4",
    "Alzate Laterali al Macchinario con Braccia Piegate": "esercizi/lateral-raise-machine.mp4",
    "Alzate Laterali al Macchinario con Braccia Distese": "esercizi/lateral-raise-machine.mp4",
    "Shoulder Press": "esercizi/shoulder-press.mp4",
    "Shoulder Press con Presa Neutra (Macchinario)": "esercizi/shoulder-press.mp4",
    "Bench Press": "esercizi/bench-press.mp4",
    "Bench Press Convergente": "esercizi/bench-press.mp4",
    "Bench Press alla Macchina": "esercizi/bench-press.mp4",
    "Chest Press Presa Neutra": "esercizi/chest-press-presa-neutra.mp4",
    "Curl con Manubri Alternato": "esercizi/curl-con-manubri-alternato.mp4",
    "Curl Alternato": "esercizi/curl-con-manubri-alternato.mp4",
    "Curl Manubri Alternati": "esercizi/curl-con-manubri-alternato.mp4",
    "Curl con Manubri Alternato con Rotazione": "esercizi/curl-con-manubri-alternato.mp4",
    "Bicipiti Manubri con Rotazione Alternati": "esercizi/curl-con-manubri-alternato.mp4",
    "Curl su Panca Inclinata": "esercizi/curl-su-panca-inclinata.mp4",
    "Curl Panca Inclinata": "esercizi/curl-su-panca-inclinata.mp4",
    "Bicipiti Manubri Panca Inclinata": "esercizi/curl-su-panca-inclinata.mp4",
    "Curl con Manubri su Panca Inclinata": "esercizi/curl-su-panca-inclinata.mp4",
    "Curl al Cavo Basso": "esercizi/curl-al-cavo-basso.mp4",
    "Curl al Cavo": "esercizi/curl-al-cavo-basso.mp4",
    "Curl ai Cavi Bassi": "esercizi/curl-al-cavo-basso.mp4",
    "Push Down con Barra": "esercizi/push-down-con-barra.mp4",
    "Push Down Barra": "esercizi/push-down-con-barra.mp4",
    "French Press su Panca Inclinata con Manubri": "esercizi/french-press-manubri-panca-inclinata.mp4",
    "French Press con Manubri su Panca Inclinata": "esercizi/french-press-manubri-panca-inclinata.mp4",
    "Rear Delts": "esercizi/rear-delts.mp4",
    "Low Row Presa Prona": "esercizi/low-row-presa-prona.mp4",
    "Rowing Machine": "esercizi/low-row-presa-prona.mp4",
    "Rowing Presa Prona": "esercizi/low-row-presa-prona.mp4",
    "Low Row Machine Presa Larga": "esercizi/low-row-presa-prona.mp4",
    "Rematore al Macchinario T-Bar": "esercizi/rematore-t-bar-macchinario.mp4",
    "Rematore T-Bar": "esercizi/rematore-t-bar-macchinario.mp4",
    "T-Bar": "esercizi/rematore-t-bar-macchinario.mp4",
    "Tbar": "esercizi/rematore-t-bar-macchinario.mp4",
    "High Row": "esercizi/high-row.mp4",
    "High Row Machine": "esercizi/high-row.mp4",
    "High Row al Macchinario": "esercizi/high-row.mp4"
  };

  var PAROLE_VUOTE = { a: 1, al: 1, alla: 1, allo: 1, ai: 1, alle: 1, gradi: 1, grado: 1 };
  function norm(nome) {
    return String(nome || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim().split(" ")
      .filter(function (parola) { return parola && !PAROLE_VUOTE[parola]; }).join(" ");
  }

  var mappa = {};
  Object.keys(VIDEO).forEach(function (nome) { mappa[norm(nome)] = BASE + VIDEO[nome]; });

  window.videoPerNome = function (nome) { return mappa[norm(nome)] || null; };
  window.videoEserciziElenco = function () { return Object.assign({}, mappa); };
})();
