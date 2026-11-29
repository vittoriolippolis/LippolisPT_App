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
  assert.equal(w.videoPerNome(""), null);
  assert.equal(w.videoPerNome(undefined), null);
});

test("ogni link della libreria video è accettato dal lettore dell'app", async () => {
  const { parseExerciseVideo } = await import("../www/src/exercise-video.mjs");
  const elenco = carica().videoEserciziElenco();
  assert.ok(Object.keys(elenco).length > 0);
  for (const url of Object.values(elenco)) assert.equal(parseExerciseVideo(url)?.kind, "file", url);
});

test("ogni video ha un nome presente nella libreria esercizi del pannello", () => {
  const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");
  const nomi = new Set([...coach.matchAll(/\{nome:"([^"]+)"/g)].map((m) => m[1].toLowerCase().replace(/\s+/g, " ").trim()));
  for (const nome of Object.keys(carica().videoEserciziElenco())) assert.ok(nomi.has(nome), nome);
});

test("app cliente e pannello caricano la libreria video e il lettore la usa", () => {
  const athlete = fs.readFileSync(path.join(www, "athlete.html"), "utf8");
  const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");
  const pannello = fs.readFileSync(path.join(www, "src", "coach-mockup.mjs"), "utf8");
  assert.match(athlete, /<script src="video-esercizi\.js[^"]*"><\/script>/);
  assert.match(coach, /<script src="video-esercizi\.js[^"]*"><\/script>/);
  assert.match(athlete, /window\.videoPerNome\?\.\(ex\.nome\)/);
  assert.match(athlete, /player\.muted=true; player\.loop=true; player\.autoplay=true/);
  assert.match(pannello, /window\.videoPerNome\?\.\(ex\.nome\)/);
});
