"use strict";
// Import dal telefono, 16/12/2026: la scheda arrivava al cliente ma non in Workout, perché la libreria salvata
// nel formato del pannello superava i 3 MB ammessi dal database.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const coach = fs.readFileSync(path.join(root, "www", "src", "coach-mockup.mjs"), "utf8");

const scheda = () => ({ nome: "Prova - 5° livello", dal: "2026-12-21", al: "2027-01-31", settimane: Array.from({ length: 6 }, (_, w) => ({ n: w + 1, dal: "2026-12-21", al: "2026-12-27", fase: "", giorni: Array.from({ length: 4 }, (_, d) => ({ dn: "Lunedì", dt: "A", titolo: "Giorno " + d, min: 60, esercizi: Array.from({ length: 6 }, (_, i) => ({ badge: "ABCDEF"[i], nome: "Esercizio " + d + i, muscolo: "", serie: 4, reps: "8-10", rir: w % 3, rec: "1:30", carico: "", step: 2.5, note: "nota " + i, unilaterale: false })) })) })) });
const senzaId = x => JSON.parse(JSON.stringify(x, (k, v) => v && v.set_type ? { ...v, id: 0 } : v));

test("una scheda compatta pesa molto meno e si riapre identica", async () => {
  const { compatta, espandi } = await import("../www/src/libreria-compatta.mjs");
  const { programToMockup } = await import("../www/src/coach-mockup-model.mjs");
  const p = { ...programToMockup(scheda(), "x"), clienti: 1, aggiornato: 5 }, prima = JSON.stringify(p);
  const c = JSON.parse(JSON.stringify(compatta(p)));
  assert.equal(JSON.stringify(p), prima, "l'originale non cambia");
  assert.ok(JSON.stringify(c).length * 5 < prima.length);
  for (const k of ["id", "nome", "clienti", "aggiornato"]) assert.equal(c[k], p[k]);
  const r = espandi(c), serie = r.weeks.flatMap(w => w.giorni.flatMap(g => g.esercizi.flatMap(e => e._advanced.sets)));
  assert.deepEqual(senzaId(r), senzaId(p));
  assert.equal(new Set(serie.map(s => s.id)).size, serie.length, "id delle serie tutti diversi");
  assert.notEqual(r.weeks[0].giorni[0].esercizi[0], r.weeks[3].giorni[0].esercizi[0], "nessun oggetto condiviso");
});

test("serie collegate tra loro: gli id restano; voci senza settimane invariate", async () => {
  const { compatta, espandi } = await import("../www/src/libreria-compatta.mjs");
  const p = { id: "a", nome: "x", weeks: [{ giorni: [{ esercizi: [{ _advanced: { sets: [{ id: "s1", set_type: "working" }, { id: "s2", set_type: "drop", parent_set_id: "s1" }] } }] }] }] };
  assert.deepEqual(espandi(JSON.parse(JSON.stringify(compatta(p)))), p);
  const app = { id: "b", nome: "y", formato: "app", program: {} };
  assert.equal(compatta(app), app); assert.equal(espandi(app), app);
});

test("pannello: salva compatto, rilegge compatto, l'import si può risalvare in Workout", () => {
  assert.match(coach, /programs:ui\.programmi\.map\(programmaDaSalvare\)/);
  assert.match(coach, /if\(p\?\.formato==="compatto"\)return espandi\(p\);/);
  assert.match(coach, /if\(fatto&&daSalvare\)return salvaInWorkout\(\);/);
  assert.match(coach, /if\(r\.stato==="pronto"\|\|\(giaAttiva&&forza\)\)\{/);
});
