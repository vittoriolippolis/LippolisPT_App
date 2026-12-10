const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const www = path.join(__dirname, "..", "www");
const athlete = fs.readFileSync(path.join(www, "athlete.html"), "utf8");
const coach = fs.readFileSync(path.join(www, "coach.html"), "utf8");

function chiave() {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync(path.join(www, "nomi-esercizi.js"), "utf8"), ctx);
  return ctx.chiaveNomeEsercizio;
}

test("nomi equivalenti: stesso storico per «Hip thrust machine» e «Hip thrust alla macchina»", () => {
  const k = chiave();
  const uguali = [
    ["Hip thrust machine", "Hip Thrust alla macchina"],
    ["Hip thrust machine", "Hip thrust al macchinario"],
    ["Rematore con manubrio", "Rematore manubri"],
    ["Lat machine con presa neutra", "Lat machine presa neutra"],
    ["Leg Press a 45°", "leg press 45 gradi"],
    ["Curl al cavo", "Curl ai cavi"]
  ];
  for (const [a, b] of uguali) assert.equal(k(a), k(b), `${a} = ${b}`);
  const diversi = [
    ["Leg Press a 45°", "Leg Press a 30°"],
    ["Croci ai cavi", "Croci ai cavi alti"],
    ["Rematore al cavo basso", "Rematore al cavo basso singolo"],
    ["Lat machine presa neutra", "Lat machine presa larga"]
  ];
  for (const [a, b] of diversi) assert.notEqual(k(a), k(b), `${a} ≠ ${b}`);
});

test("lo storico usa il nome canonico in app e pannello", () => {
  assert.match(athlete, /<script src="nomi-esercizi\.js[^"]*"><\/script>/);
  assert.match(coach, /<script src="nomi-esercizi\.js[^"]*"><\/script>/);
  assert.match(athlete, /function chiaveEsercizio\(ex\)\{ return ex\.ms>1 \? chiaveNome\(ex\.nome\)/);
  assert.match(athlete, /const key=chiaveEsercizio\(e\);/);
  assert.match(athlete, /choices\.find\(e=>chiaveNome\(e\.nome\)===normalized\)/);
  const model = fs.readFileSync(path.join(www, "src", "coach-mockup-model.mjs"), "utf8");
  assert.match(model, /import "\.\.\/nomi-esercizi\.js";/);
  assert.match(model, /globalThis\.chiaveNomeEsercizio\(name\)/);
});

test("pannello: storico unito per nomi equivalenti, col nome più recente", async () => {
  const { athleteWeightHistory } = await import(path.join(www, "src", "coach-mockup-model.mjs"));
  const { exercises } = athleteWeightHistory({ sessioni: [
    { ts: 1, esercizi: [{ nome: "Hip thrust machine", sets: [{ kg: 90, reps: 8 }] }] },
    { ts: 2, esercizi: [{ nome: "Hip Thrust alla macchina", sets: [{ kg: 92.5, reps: 8 }] }] }
  ] });
  assert.equal(exercises.length, 1);
  assert.equal(exercises[0].name, "Hip Thrust alla macchina");
  assert.equal(exercises[0].entries.length, 2);
});

test("tornando dallo storico si resta sull'esercizio, non si riparte dal primo", () => {
  assert.match(athlete, /scrollPrimaStorico=view\.scrollTop; storicoEx=ex\.nome;/);
  assert.match(athlete, /getElementById\('sback'\)\.onclick=\(\)=>\{ workoutView='detail'; renderWorkout\(\); tornaAlloScroll\(scrollPrimaStorico\); \}/);
});

test("anteprima del video anche a card chiusa", () => {
  assert.match(athlete, /class="card-thumb" aria-label="Guarda il video di/);
  assert.match(athlete, /\.card\.ha-anteprima \.card-top>\.badge\{display:none;\}/);
  assert.match(athlete, /\.card\.ha-anteprima\.if-video\.open \.card-top>\.card-thumb\{display:none;\}/);
});

test("iPhone: timer senza ricostruzioni a ogni tick, campi toccabili per intero, niente zoom", () => {
  const fn = athlete.slice(athlete.indexOf("function updateTimerBar(){"), athlete.indexOf("// ====== CONSIGLI ALIMENTARI"));
  assert.match(fn, /if\(bar\.dataset\.forma!==forma \|\| !bar\.querySelector\('#tbStop'\)\)\{/);
  assert.equal((fn.match(/bar\.innerHTML=/g) || []).length, 1);
  assert.match(athlete, /touch-action:manipulation;/);
  assert.match(athlete, /\.set \.field span,\.set-mini \.field span\{pointer-events:none;\}/);
  assert.match(athlete, /@supports \(-webkit-touch-callout:none\)\{\s*\.set \.field input[^}]*font-size:16px;/);
  assert.match(athlete, /querySelectorAll\('\.set \.field,\.set-mini \.field'\)\.forEach\(f=>f\.addEventListener\('click'/);
});
