// File .md per il coach (anche da telefono): questionari, storico pesi della scheda, pacchetto cambio scheda.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const www = path.join(__dirname, "..", "www");
const coach = fs.readFileSync(path.join(www, "src", "coach-mockup.mjs"), "utf8");

const valutazione = { kind: "valutazione", created_at: "2026-12-14T10:00:00Z", meta: { scheda: "Rosa - 9° livello", sedute: 22, sedutePreviste: 24 },
  answers: { voto: 8, soddisfatto: "si", durata_ok: "no", durata_ok_dettaglio: "troppo lunghe", articolari: "si", articolari_dettaglio: "spalla dx", recupero: "Bene", cambiamenti: ["Niente"] } };
const anamnesi = { kind: "anamnesi", created_at: "2026-09-01T10:00:00Z", meta: {}, answers: { obiettivo: "Glutei" } };
const scheda = { name: "Rosa - 9° livello", start: "2026-10-01", end: "2026-11-12", ongoing: false, expected: 24, skipped: 2 };
const sedute = [
  { ts: Date.parse("2026-11-03"), title: "MISTO B", week: 5, note: "stanca", exercises: [
    { name: "Hip thrust machine", unit: "reps", sets: [{ series: "1", kg: 90, reps: 8, rir: 1 }, { series: "2", kg: 90, reps: 8, rir: null }] },
    { name: "Affondi bulgari", unit: "reps", sets: [{ series: "1 DX", kg: 10, reps: 10, rir: 1 }, { series: "1 SX", kg: 10, reps: 9, rir: 1 }] }] },
  { ts: Date.parse("2026-11-10"), title: "MISTO B", week: 6, exercises: [{ name: "Hip Thrust alla macchina", unit: "reps", note: "facile", sets: [{ series: "1", kg: 92.5, reps: 8, rir: 2 }] }] }];
const programma = { settimane: [{ n: 1, giorni: [{ esercizi: [{ nome: "Hip thrust machine", serie: "3", reps: "8-10", rir: 1, rec: "2:00" }] }] },
  { n: 4, fase: "Scarico", giorni: [{ esercizi: [{ nome: "Hip thrust machine", serie: "2", reps: "15-20", rir: 3 }] }] }] };
const pesate = [{ ts: Date.parse("2026-10-02"), v: 61.2 }, { ts: Date.parse("2026-11-11"), v: 60.4 }, { ts: Date.parse("2026-12-10"), v: 60 }];

test("nome del file senza caratteri che i telefoni rovinano", async () => {
  const { nomeFile } = await import(path.join(www, "src", "export-md.mjs"));
  assert.equal(nomeFile("Rosa Argentiere", "Cambio scheda", "Rosa - 9° livello"), "Rosa Argentiere - Cambio scheda - Rosa - 9 livello.md");
  assert.equal(nomeFile("Niccolò D'Amico", "Anamnesi"), "Niccolò D Amico - Anamnesi.md");
});

test("questionario: tutte le risposte, quelle da notare in cima", async () => {
  const { questionarioMd } = await import(path.join(www, "src", "export-md.mjs"));
  const md = questionarioMd(valutazione, "Rosa Argentiere");
  assert.match(md, /^# Valutazione · Rosa - 9° livello · Rosa Argentiere/);
  assert.match(md, /22\/24 sedute fatte/);
  assert.match(md, /## Da notare\n- ⚠️ Qualche esercizio ti ha creato problemi o fastidi a livello articolare\? \*\*Sì · spalla dx\*\*/);
  assert.match(md, /I tempi di durata[^\n]*\*\*No · troppo lunghe\*\*/);
  assert.match(md, /Che voto dai[^\n]*\*\*8 su 10\*\*/);
});

test("storico della scheda: progressione per esercizio, nomi equivalenti uniti, lati, pesate del periodo, scarico", async () => {
  const { storicoSchedaMd } = await import(path.join(www, "src", "export-md.mjs"));
  const md = storicoSchedaMd({ cliente: "Rosa Argentiere", scheda, sedute, pesate, programma });
  assert.match(md, /### Hip Thrust alla macchina\nScheda: 3 × 8-10 · RIR 1 · rec 2:00 \(dalla sett\. 1\) · 2 × 15-20 · RIR 3 \(dalla sett\. 4, scarico\)/);
  assert.match(md, /Serie migliore: 90×8 \(3 nov\) → 92,5×8 \(10 nov\)/);
  assert.match(md, /\| 3 nov \| 5 \| MISTO B \| 90×8 @1 · 90×8 \|\n\| 10 nov \| 6 \| MISTO B \| 92,5×8 @2 \|/);
  assert.match(md, /DX 10×10 @1 · SX 10×9 @1/);
  assert.match(md, /61,2 kg \(2 ott\) → 60,4 kg \(11 nov\) · -0,8 kg · 2 pesate/);
  assert.match(md, /Note del cliente: 10 nov: facile/);
  assert.match(md, /- 3 nov · MISTO B: stanca/);
});

test("pacchetto cambio scheda: valutazione di quella scheda, storico, anamnesi", async () => {
  const { pacchettoCambioSchedaMd } = await import(path.join(www, "src", "export-md.mjs"));
  const md = pacchettoCambioSchedaMd({ cliente: "Rosa Argentiere", scheda, sedute, pesate, programma, questionari: [anamnesi, valutazione] });
  const iVal = md.indexOf("## Valutazione · Rosa - 9° livello"), iSto = md.indexOf("## Storico pesi"), iAna = md.indexOf("## Anamnesi");
  assert.ok(iVal > 0 && iVal < iSto && iSto < iAna);
  assert.match(md, /ultima pesata 60 kg \(10 dic\)/);
  assert.match(md, /Obiettivo della programmazione \*\*Glutei\*\*/);
  const senza = pacchettoCambioSchedaMd({ cliente: "Rosa", scheda, sedute, questionari: [] });
  assert.match(senza, /## Valutazione della scheda\n\nNon ancora compilata dal cliente\./);
});

test("pannello coach: pulsanti per scaricare, condivisione su iPhone", () => {
  assert.match(coach, /data-qdl="\$\{i\}">\$\{ui\.I\.download\|\|""\}Scarica<\/button>/);
  assert.doesNotMatch(coach, /\.md"\)|Scarica \.md/);
  assert.match(coach, /button\("mockQstAll","Scarica tutti"\)/);
  assert.match(coach, /button\("mockDetailStorico","Scarica storico pesi"\)\+button\("mockDetailPacchetto","Scarica pacchetto cambio scheda",true\)/);
  assert.match(coach, /button\("mockWeightMd","Scarica storico"\)\}\$\{button\("mockWeightPack","Scarica cambio scheda",true\)/);
  assert.match(coach, /if\(ios&&navigator\.canShare\)\{/);
  assert.match(coach, /await navigator\.share\(\{files:\[file\],title:nome\}\)/);
});

test("anamnesi con l'età e nome e cognome del cliente in ogni file", async () => {
  const { ANAMNESI, VERSIONE } = await import(path.join(www, "src", "questionari.mjs"));
  const eta = ANAMNESI.sezioni[0].domande[0];
  assert.deepEqual({ id: eta.id, tipo: eta.tipo, unita: eta.unita }, { id: "eta", tipo: "numero", unita: "anni" });
  assert.ok(VERSIONE >= 2);
  const { questionarioMd, storicoSchedaMd, pacchettoCambioSchedaMd } = await import(path.join(www, "src", "export-md.mjs"));
  assert.match(questionarioMd({ ...anamnesi, answers: { eta: 34 } }, "Rosa Argentiere"), /Cliente: \*\*Rosa Argentiere\*\*[\s\S]*Quanti anni hai\? \*\*34 anni\*\*/);
  assert.match(storicoSchedaMd({ cliente: "Rosa Argentiere", scheda, sedute }), /Cliente: \*\*Rosa Argentiere\*\*/);
  assert.match(pacchettoCambioSchedaMd({ cliente: "Rosa Argentiere", scheda, sedute }), /^# Cambio scheda · Rosa Argentiere\n\nCliente: \*\*Rosa Argentiere\*\*/);
  assert.match(coach, /const nomeCompleto=c=>\[c\.first_name,c\.last_name\]/);
  assert.doesNotMatch(coach, /Md\(\{cliente:c\.nome|questionarioMd\(q,c\.nome|nomeFile\(c\.nome/);
});
