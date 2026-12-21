// La tecnica d'intensità compare accanto alle ripetizioni della serie: «6-8 + Stripping». App, pannello e PDF.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const src = (f) => pathToFileURL(path.join(__dirname, "..", "www", "src", f)).href;

const NOTE = {
  Stripping: "ULTIMA SERIE - stripping: arrivato a cedimento scala il carico del 20% e chiudi altre reps, poi scala ancora.",
  "Drop set": "ULTIMA SERIE - drop set: recupera 20\" e con lo stesso carico chiudi altre reps.",
  "Rest-pause": "ULTIMA SERIE - rest-pause: arriva a cedimento, recupera 15\" e strappa qualche altra ripetizione, ripeti per due volte.",
  "Serie interrotte": "Ultima serie a serie interrotte: 5 colpi, 20\" di pausa, altri 5, 20\" di pausa, e chiudi.",
  MI40: "Ultima serie MI40: 40\" di lavoro continuo senza pause con un carico da 12 RM."
};
for (const [nome, note] of Object.entries(NOTE)) test(`3 serie da 6-8 con ${nome} nell'ultima`, async () => {
  const { gruppiReps } = await import(src("tecniche.mjs"));
  assert.deepEqual(gruppiReps({ serie: 3, reps: "6-8", note }), [{ n: 2, t: "6-8" }, { n: 1, t: `6-8 + ${nome}` }]);
});

test("ripetizioni diverse per serie, top set e nessuna tecnica", async () => {
  const { gruppiReps, preparaTecniche } = await import(src("tecniche.mjs"));
  assert.deepEqual(gruppiReps({ serie: 3, reps: "1 x 5-7 - 2 x 10-12", repsSerie: ["5-7", "10-12", "10-12"], note: "Top set e bake off: riparti dal carico che conosci." }),
    [{ n: 1, t: "5-7 Top set" }, { n: 2, t: "10-12 Bake off" }]);
  assert.equal(gruppiReps({ serie: 3, reps: "6-8", note: "Gomiti fermi." }), null);
  const p = preparaTecniche({ settimane: [{ giorni: [{ esercizi: [{ nome: "Croci", serie: 3, reps: "6-8", note: NOTE.Stripping }] }] }] });
  assert.equal(p.settimane[0].giorni[0].esercizi[0].tecniche[2].reps_testo, "6-8 + Stripping");
});

test("PDF: due righe nella colonna ripetizioni", async () => {
  const { workoutPdfModel } = await import(src("pdf-export.mjs"));
  const m = workoutPdfModel({ settimane: [{ n: 1, giorni: [{ titolo: "A", esercizi: [{ nome: "Croci", serie: 3, reps: "6-8", note: NOTE.Stripping }] }] }] });
  assert.equal(m.blocchi[0].giorni[0].esercizi[0].reps, "2 x 6-8\n1 x 6-8 + Stripping");
});

test("builder del pannello: anteprima delle serie", async () => {
  const { anteprimaSerie } = await import(src("coach-mockup-model.mjs"));
  assert.equal(anteprimaSerie({ serie: "3", rip: "6/8", tecnica: { t: "stripping", serie: "ultima" } }), "2 × 6-8 · 1 × 6-8 + Stripping");
  assert.equal(anteprimaSerie({ serie: "3", rip: "8-10", tecnica: { t: "rest_pause", serie: "ultime2" } }), "1 × 8-10 · 2 × 8-10 + Rest-pause");
  assert.equal(anteprimaSerie({ serie: "3", rip: "8-10" }), "");
});

test("app cliente: ripetizioni della serie giusta anche per lato", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "www", "athlete.html"), "utf8");
  assert.match(html, /targetReps=repsDiSerie\(ex,k-1\)/);
  assert.match(html, /tec\.reps_testo\|\|''/);
});
