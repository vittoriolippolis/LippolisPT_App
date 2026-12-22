const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const www = path.join(__dirname, "..", "www");
const sorgente = fs.readFileSync(path.join(www, "video-esercizi.js"), "utf8");

function carica() {
  const window = {};
  vm.runInNewContext(sorgente, { window });
  return window;
}

test("i video R2 si trovano per nome, senza badare a maiuscole e spazi", () => {
  const w = carica();
  const url = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/esercizi/leg-extension.mp4";
  assert.equal(w.videoPerNome("Leg Extension"), url);
  assert.equal(w.videoPerNome("  leg   extension "), url);
  assert.equal(w.videoPerNome("Leg Extension Singola"), null);
  const press = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/esercizi/leg-press.mp4";
  for (const nome of ["Leg Press 45", "Leg press a 45°", "LEG PRESS A 45 GRADI", "Leg Press 30", "leg press a 30°"]) assert.equal(w.videoPerNome(nome), press, nome);
  assert.equal(w.videoPerNome("Leg Press a 45° Singola"), null);
  assert.equal(w.videoPerNome("Leg Press orizzontale"), null);
  const calf = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/esercizi/calf-raises-alla-pressa.mp4";
  for (const nome of ["Calf Raises alla Pressa a 45°", "Calf raises alla leg press", "Calf press", "calf press 60", "Calf alla pressa"]) assert.equal(w.videoPerNome(nome), calf, nome);
  const r2 = "https://pub-d4e54ef1a6ca43a99014ada76b3b5399.r2.dev/esercizi/";
  for (const nome of ["Leg Curl Seduto", "Leg curl da seduto", "leg curl seduto"]) assert.equal(w.videoPerNome(nome), r2 + "leg-curl-seduto.mp4", nome);
  for (const nome of ["Belt Squat al Macchinario", "Belt squat", "Belt squat machine"]) assert.equal(w.videoPerNome(nome), r2 + "belt-squat.mp4", nome);
  assert.equal(w.videoPerNome("Leg curl da seduto con punte dei piedi basse"), r2 + "leg-curl-seduto.mp4");
  for (const nome of ["Pendulum Squat", "Pendulum", "pendulum squat"]) assert.equal(w.videoPerNome(nome), r2 + "pendulum-squat.mp4", nome);
  for (const nome of ["Pendulum Squat Sumo", "Pendulum Squat Stance Stretta"]) assert.equal(w.videoPerNome(nome), r2 + "pendulum-squat.mp4", nome);
  assert.equal(w.videoPerNome("Adductor machine con busto in avanti"), r2 + "adductor-machine.mp4");
  for (const nome of ["Affondi Singoli allo Squat Pendulum", "Adduttori incrocio gambe", "Iperestensione lombare"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["Spinte manubri 30", "spinte panca 30 con manubri", "Spinte su panca inclinata con manubri", "Spinte con Manubri su Panca Inclinata"]) assert.equal(w.videoPerNome(nome), r2 + "spinte-manubri-panca-30.mp4", nome);
  for (const nome of ["Spinte con Manubri Uniti su Panca a 30°", "Spinte su panca inclinata con manubri uniti", "Spinte con manubri presa neutra su panca inclinata", "Spinte con Manubri su Panca 45° Presa Neutra", "Panca inclinata 75° spinte con manubri"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["bayesian curl", "Bayesian curl ai cavi bassi", "Bayesian curl hammer"]) assert.equal(w.videoPerNome(nome), r2 + "bayesian-curl.mp4", nome);
  for (const nome of ["Curl machine", "Curl al macchinario", "Curl Bicipiti al Macchinario"]) assert.equal(w.videoPerNome(nome), r2 + "curl-bicipiti-al-macchinario.mp4", nome);
  assert.equal(w.videoPerNome("Curl Panca Scott al Macchinario Presa Neutra"), r2 + "curl-machine.mp4");
  for (const nome of ["Shoulder Press", "Shoulder Press con Presa Neutra (Macchinario)"]) assert.equal(w.videoPerNome(nome), r2 + "shoulder-press.mp4", nome);
  for (const nome of ["Shoulder press 75", "Shoulder press multi 75"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["Bench press", "Bench press convergente", "Bench press alla macchina"]) assert.equal(w.videoPerNome(nome), r2 + "bench-press.mp4", nome);
  assert.equal(w.videoPerNome("Chest Press Convergente"), null);
  assert.equal(w.videoPerNome("Chest Press presa neutra"), r2 + "chest-press-presa-neutra.mp4");
  for (const nome of ["Chest press inclinata presa neutra", "Chest Press"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["curl alternato", "curl con manubri alternato", "Curl manubri alternati", "Curl con manubri alternato con rotazione", "Bicipiti Manubri con rotazione alternati"]) assert.equal(w.videoPerNome(nome), r2 + "curl-con-manubri-alternato.mp4", nome);
  for (const nome of ["Bicipiti manubri", "Curl Alternato con Spalla Intraruotata", "curl seduto alternato", "Curl Alternato su Panca Inclinata"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["Curl panca inclinata", "Bicipiti Manubri panca inclinata", "Curl con Manubri su Panca Inclinata"]) assert.equal(w.videoPerNome(nome), r2 + "curl-su-panca-inclinata.mp4", nome);
  for (const nome of ["Curl su panca inclinata alternato", "Curl Singolo su Panca Inclinata", "hammer curl su panca inclinata"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["Curl al cavo basso", "curl al cavo", "Curl ai cavi bassi"]) assert.equal(w.videoPerNome(nome), r2 + "curl-al-cavo-basso.mp4", nome);
  for (const nome of ["Curl ai Cavi Bassi con Maniglie", "Curl al cavo basso singolo", "Curl al cavo basso con corda", "Bayesian curl ai cavi bassi"]) assert.notEqual(w.videoPerNome(nome), r2 + "curl-al-cavo-basso.mp4", nome);
  for (const nome of ["Peck Back al macchinario", "Peck back", "Peck back gomiti alti"]) assert.equal(w.videoPerNome(nome), r2 + "peck-back.mp4", nome);
  assert.equal(w.videoPerNome("Peck back presa neutra"), null);
  for (const nome of ["Lateral raise machine", "Alzate Laterali al macchinario", "Alzate Laterali al Macchinario con Braccia Piegate", "Alzate Laterali al Macchinario con Braccia Distese"]) assert.equal(w.videoPerNome(nome), r2 + "lateral-raise-machine.mp4", nome);
  const nuovi = {
    "push-down-con-barra": ["Push Down con Barra", "Push Down Barra"],
    "french-press-manubri-panca-inclinata": ["French Press su Panca Inclinata con Manubri", "French Press con Manubri su Panca Inclinata"],
    "rear-delts": ["Rear Delts"],
    "low-row-presa-prona": ["Low Row Presa Prona", "Rowing Machine", "Rowing Presa Prona", "Low Row Machine Presa Larga"],
    "rematore-t-bar-macchinario": ["Rematore al Macchinario T-Bar", "Rematore T-Bar", "T-Bar", "Tbar"],
    "high-row": ["High Row", "High Row Machine", "High Row al Macchinario"],
  };
  for (const [file, nomi] of Object.entries(nuovi)) for (const nome of nomi) assert.equal(w.videoPerNome(nome.toLowerCase()), r2 + file + ".mp4", nome);
  for (const nome of ["Delts machine", "Push Down con corda", "Push down seduto", "French Press manubri", "French press con bilanciere EZ su panca inclinata", "Low Row Presa Neutra", "Low Row Singolo Presa Prona", "Vertical Row Machine", "Rematore al Macchinario T-Bar con Presa Neutra", "Rematore T-Bar Singolo", "Pull Down Singolo al Macchinario", "Lat Machine Singola", "iliac pulldown"]) assert.equal(w.videoPerNome(nome), null, nome);
  for (const nome of ["Adductor machine", "Adduttori macchinario", "Adduttori"]) assert.equal(w.videoPerNome(nome), r2 + "adductor-machine.mp4", nome);
  for (const nome of ["Hyperextension", "Hyperextension machine", "Hyperextension con disco"]) assert.equal(w.videoPerNome(nome), r2 + "hyperextension.mp4", nome);
  assert.equal(w.videoPerNome(""), null);
  assert.equal(w.videoPerNome(undefined), null);
});

test("ogni link della libreria video è accettato dal lettore dell'app", async () => {
  const { parseExerciseVideo } = await import("../www/src/exercise-video.mjs");
  const elenco = carica().videoEserciziElenco();
  assert.ok(Object.keys(elenco).length > 0);
  for (const url of Object.values(elenco)) assert.equal(parseExerciseVideo(url)?.kind, "file", url);
});

test("ogni video corrisponde a un esercizio della libreria del pannello", () => {
  const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");
  const w = carica();
  const trovati = new Set([...coach.matchAll(/\{nome:"([^"]+)"/g)].map((m) => w.videoPerNome(m[1])).filter(Boolean));
  for (const url of new Set(Object.values(w.videoEserciziElenco()))) assert.ok(trovati.has(url), url);
});

test("la libreria ha i nomi giusti delle leg press verticali", () => {
  const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");
  assert.match(coach, /\{nome:"Leg Press Verticale",/);
  assert.match(coach, /\{nome:"Leg Press Verticale Singola",/);
  assert.doesNotMatch(coach, /Verticale( Singola)? al Multipower/);
});

test("app cliente e pannello caricano la libreria video e il lettore la usa", () => {
  const athlete = fs.readFileSync(path.join(www, "athlete.html"), "utf8");
  const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");
  const pannello = fs.readFileSync(path.join(www, "src", "coach-mockup.mjs"), "utf8");
  assert.match(athlete, /<script src="video-esercizi\.js[^"]*"><\/script>/);
  assert.match(coach, /<script src="video-esercizi\.js[^"]*"><\/script>/);
  assert.match(athlete, /window\.videoPerNome\?\.\(ex\.nome\)/);
  assert.match(athlete, /player\.muted=true; player\.loop=true; player\.autoplay=true/);
  assert.match(athlete, /frame\.className=media\.kind==='file'\?'em-frame em-file':'em-frame'/);
  assert.match(athlete, /\.em-frame\.em-file\{aspect-ratio:auto/);
  assert.match(pannello, /window\.videoPerNome\?\.\(ex\.nome\)/);
});
