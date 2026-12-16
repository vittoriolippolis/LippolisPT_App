// Import delle schede Excel dal pannello coach (anche da telefono): traduzione di lpt_schede.py.
// Il 16/12/2026 è stato confrontato con l'app per PC sulle 4 schede reali (Francesca, Marika, Micaela, Vittorio):
// zero differenze su settimane, giorni, esercizi e campi. Qui i casi principali restano bloccati.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const www = path.join(__dirname, "..", "www");
const imp = () => import(path.join(www, "src", "import-scheda.mjs"));
const coach = fs.readFileSync(path.join(www, "src", "coach-mockup.mjs"), "utf8");
const html = fs.readFileSync(path.join(www, "coach.html"), "utf8");

const H = ["Nome_Programma", "Numero_Settimane", "Settimana", "Giorno_Numero", "Nome_Workout", "Nome_Esercizio", "Tipo_Parametro", "Serie", "Ripetizioni_Tempo", "Recupero", "Peso", "RPE", "RIR", "TUT", "Note", "Superserie"];
const riga = (w, g, giorno, es, serie, rip, rec, extra = {}) => H.map(h => ({ Nome_Programma: w === 1 && g === 1 ? "X" : null, Numero_Settimane: w === 1 && g === 1 ? 4 : null,
  Settimana: w, Giorno_Numero: g, Nome_Workout: giorno, Nome_Esercizio: es, Tipo_Parametro: "Ripetizioni", Serie: serie, Ripetizioni_Tempo: rip, Recupero: rec, ...extra })[h] ?? null);
const righe = [H,
  riga(1, 1, "Allenamento UPPER", "Panca piana", 3, "8/10", 0.0625, { RIR: 1 }),
  riga(1, 1, "Allenamento UPPER", "Curl manubri", 3, "10-12", 90, { Superserie: "A" }),
  riga(1, 1, "Allenamento UPPER", "Push down", 3, "12-15", "01:00", { Superserie: "A" }),
  riga(1, 2, "Allenamento LOWER", "Affondi bulgari", 2, "8-10 per gamba", "01:00", { RPE: 8 }),
  riga(1, 2, "Allenamento LOWER", "Plank", 2, "1:00", "60", { Tipo_Parametro: "Tempo" }),
  riga(3, 1, "Allenamento UPPER — Scarico", "Panca piana", 2, "15-20", "01:30", { RIR: 3 }),
  riga(3, 2, "Allenamento LOWER — Scarico", "Affondi bulgari", 2, "15 per gamba", "01:00")];
const clienti = [{ id: "u1", first_name: "Rosa", last_name: "Argentiere", display_name: "Rosa", status: "active" },
  { id: "u2", first_name: "Marco", last_name: "Sospeso", status: "suspended" }];

test("Excel completo: settimane variabili, scarico, superserie, recuperi come orario Excel, tempo, unilaterali", async () => {
  const { preparaScheda } = await imp();
  const r = preparaScheda({ nomeFile: "Rosa Argentiere - 10° livello (1).xlsx", righe, clienti, libreria: [{ nome: "Panca piana", muscolo: "Petto", video: "v.mp4" }], inizio: "2026-12-21" });
  assert.equal(r.stato, "pronto");
  assert.equal(r.nome, "Rosa Argentiere - 10° livello");
  assert.equal(r.cliente.id, "u1");
  assert.equal(r.numSettimane, 4);
  assert.deepEqual(r.varianti, [3]);
  const p = r.programma;
  assert.equal(p.dal, "2026-12-21"); assert.equal(p.al, "2027-01-17");
  assert.deepEqual(p.settimane.map(w => w.fase), ["", "", "Scarico", ""]);
  const [up, low] = p.settimane[0].giorni;
  assert.equal(up.titolo, "UPPER"); assert.equal(up.dn, "Lunedì"); assert.equal(low.dt, "B");
  const [panca, curl, push] = up.esercizi;
  assert.deepEqual([panca.badge, panca.reps, panca.rec, panca.rir, panca.muscolo, panca.video, panca.video_ref, panca.step], ["A", "8-10", "1:30", 1, "Petto", "v.mp4", "v.mp4", 2.5]);
  assert.deepEqual([curl.badge, curl.ss, curl.rec, curl.step, push.badge, push.ss], ["B1", "A", "1:30", 2, "B2", "A"]);
  const [bulgari, plank] = low.esercizi;
  assert.deepEqual([bulgari.unilaterale, bulgari.rir], [true, 2]);
  assert.deepEqual([plank.unita, plank.reps], ["sec", "60"]);
  assert.equal(p.settimane[2].giorni[0].titolo, "UPPER");
  assert.equal(p.settimane[2].giorni[0].esercizi[0].reps, "15-20");
  assert.deepEqual(r.fuori, ["Curl manubri", "Push down", "Affondi bulgari", "Plank"]);
});

test("cliente: non trovato → solo Workout; sospeso → solo Workout; omonimi → da correggere", async () => {
  const { preparaScheda } = await imp();
  const base = { righe, libreria: [], inizio: "2026-12-21" };
  assert.equal(preparaScheda({ ...base, nomeFile: "Scheda standard - Upper Lower.xlsx", clienti }).stato, "libreria");
  assert.equal(preparaScheda({ ...base, nomeFile: "Marco Sospeso - 1° livello.xlsx", clienti }).stato, "libreria");
  assert.equal(preparaScheda({ ...base, nomeFile: "Rosa Argentiere - 1.xlsx", clienti: [...clienti, { ...clienti[0], id: "u3" }] }).stato, "da_correggere");
});

test("errori chiari: manca la Settimana 1, serie oltre 20, Settimana non numerica", async () => {
  const { preparaScheda } = await imp();
  const e = rr => preparaScheda({ nomeFile: "Rosa Argentiere - x.xlsx", righe: rr, clienti, inizio: "2026-12-21" }).errore;
  assert.match(e([H, riga(2, 1, "A", "Panca", 3, "8", "1:00")]), /manca la Settimana 1/);
  assert.match(e([H, riga(1, 1, "A", "Panca", 25, "8", "1:00")]), /serie mancanti o oltre 20/);
  assert.match(e([H, riga("due", 1, "A", "Panca", 3, "8", "1:00")]), /colonna Settimana: valore non numerico/);
});

test("ripetizioni serie per serie, recuperi, prossimo lunedì, arrotondamento come Python", async () => {
  const { repsApp, recuperoTesto, prossimoLunedi } = await imp();
  assert.deepEqual(repsApp("2 x 6/8 - 1 x 10/12", 3), ["2 x 6-8 - 1 x 10-12", ["6-8", "6-8", "10-12"], null]);
  assert.match(repsApp("cedimento tecnico", 3)[2], /non inizia con un numero/);
  assert.equal(recuperoTesto(0.0625), "01:30");
  assert.equal(recuperoTesto(90), "01:30");
  assert.equal(recuperoTesto("01:30:00"), "01:30");
  assert.equal(prossimoLunedi(new Date(2026, 11, 16)), "2026-12-21");
  assert.equal(prossimoLunedi(new Date(2026, 11, 21)), "2026-12-21");
});

test("pannello coach: Importa Excel in Workout e nella programmazione del cliente, pubblicazione verificata", () => {
  assert.match(html, /id="impXls">'\+I\.upload\+' Importa Excel<\/button>/);
  assert.match(html, /window\.CoachDB\?\.importaSchedeExcel\?\.\(\)/);
  assert.match(coach, /button\("mockImportXls","Importa Excel"\)/);
  assert.match(coach, /window\.CoachDB=\{conferma,importaSchedeExcel,/);
  assert.match(coach, /adminCall\("saveProgramDraft",\{clientUid:r\.cliente\.id,draftId:null,expectedRevision:0,program:r\.programma\}\)/);
  assert.match(coach, /if\(attiva\.version_id!==esito\.versionId\)throw new Error/);
  assert.match(coach, /fromStoredProgram\(\{id:vecchia\?\.id\|\|crypto\.randomUUID\(\),nome:r\.nome,formato:"app",program:r\.programma/);
});
