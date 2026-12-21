// Ripubblicare la stessa scheda con una correzione non deve far perdere sedute, serie in corso e note; carichi salvati male riparati.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const A = require(path.join(__dirname, "..", "www", "allinea-scheda.js"));

const scheda = (giorni, extra = {}) => ({ nome: "Prova - 2° livello", settimane: [{ n: 1, dal: "2026-12-14", al: "2026-12-20", giorni }], ...extra });
const g = (titolo, ...nomi) => ({ titolo, esercizi: nomi.map((nome) => ({ nome })) });
const V1 = scheda([g("Gambe", "Squat", "Leg curl"), g("Petto", "Panca")]);
const seduta = (extra = {}) => ({ id: "s1", ts: Date.parse("2026-12-15T10:00:00"), prog: "Prova - 2° livello", programVersionId: "v1", settimana: 1, giorno: 0, titolo: "Gambe", esercizi: [], ...extra });

test("la seduta fatta resta fatta, anche se il giorno è stato spostato", () => {
  const uguale = A.allineaSedute([seduta()], V1, "v2");
  assert.deepEqual([uguale.cambiate, uguale.sessioni[0].programVersionId, uguale.sessioni[0].giorno, uguale.sessioni[0].versioni], [1, "v2", 0, ["v1"]]);
  assert.equal(A.allineaSedute([seduta()], scheda([g("Petto"), g("Gambe")]), "v2").sessioni[0].giorno, 1);
  assert.equal(A.allineaSedute(uguale.sessioni, V1, "v2").cambiate, 0);
  assert.equal(A.allineaSedute(uguale.sessioni, V1, "v1").cambiate, 0, "un telefono non aggiornato non torna indietro");
});

test("un blocco nuovo non eredita le sedute di quello vecchio", () => {
  const nuovo = scheda(V1.settimane[0].giorni); nuovo.settimane = [{ ...nuovo.settimane[0], dal: "2027-01-04", al: "2027-01-10" }];
  assert.equal(A.allineaSedute([seduta()], nuovo, "v2").cambiate, 0);
  assert.equal(A.allineaSedute([seduta()], { ...V1, nome: "Prova - 3° livello" }, "v2").cambiate, 0);
  assert.equal(A.allineaSedute([seduta({ importata: true })], V1, "v2").cambiate, 0);
});

test("serie in corso e note seguono l'esercizio per nome", () => {
  const V2 = scheda([g("Petto", "Panca"), g("Gambe", "Riscaldamento", "Squat", "Leg curl")]);
  const d = A.migraInCorso({ statoSett: { "v:v1:0": { 0: { 1: { sets: [{ kg: "40", reps: "10" }] } } } }, noteSessione: { "v:v1:1-0": "ginocchio ok" }, ultimaSeduta: { w: 0, i: 0, v: "v1" } }, V1, "v1", V2, "v2");
  assert.deepEqual(d.statoSett["v:v2:0"], { 1: { 2: { sets: [{ kg: "40", reps: "10" }] } } });
  assert.equal(d.noteSessione["v:v2:1-1"], "ginocchio ok");
  assert.deepEqual(d.ultimaSeduta, { w: 0, i: 1, v: "v2" });
});

test("41 + «41 / 25» torna 41,25; drop set e stripping restano come sono", () => {
  assert.deepEqual(A.carichiSanati({ kg: 41, kgTesto: "41 / 25", reps: 10 }), { kg: 41.25, reps: 10 });
  assert.deepEqual(A.carichiSanati({ kg: 102, kgTesto: "102 / 50", reps: 6 }), { kg: 102.5, reps: 6 });
  for (const st of [{ kg: 40, kgTesto: "40 / 25", repsTesto: "10 + 8", reps: 10 }, { kg: 40, kgTesto: "40 / 25", blocchi: [{ kg: 25, reps: 8 }], reps: 10 }, { kg: 30, kgTesto: "30 / 20", reps: 8 }]) assert.equal(A.carichiSanati(st), st);
  assert.equal(A.sanaSedute([seduta({ esercizi: [{ nome: "Squat", sets: [{ kg: 41, kgTesto: "41 / 25", reps: 10 }] }] })]).cambiate, 1);
});
