// Carichi suggeriti quando ripetizioni o RIR cambiano (scarico, nuova scheda), niente «+1 rep», unilaterali dal nome.
// Il motore vero dell'app viene estratto da athlete.html ed eseguito con i dati di ogni caso.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const www = path.join(__dirname, "..", "www");
const html = fs.readFileSync(path.join(www, "athlete.html"), "utf8");
const tra = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const codice = [
  tra("  // ====== ESERCIZI UNILATERALI ======", "  function slotCount("),
  tra("  function valoreSerie(", "  function serieACorpoLibero("),
  tra("  function serieACorpoLibero(", "  function leggiSerie("),
  tra("  // ====== MOTORE PROGRESSIONE CARICHI", "  // Serie della volta precedente"),
  tra("  // Settimana di scarico:", "  // Chiude la sessione:")
].join("\n");

function motore({ PROGRAMMA, settCorr, sessioni }) {
  const ctx = { PROGRAMMA, settCorr, giornoCorr: 0, giorni: PROGRAMMA.settimane[settCorr].giorni, sessioni,
    ultimiPesi: {}, ultimiPerGiorno: {}, nomiUltimi: {}, ultimiNormali: {}, perGiornoNormali: {},
    window: { ruoliCarichiDaNota: require(path.join(www, "note-carichi.js")).ruoliCarichiDaNota }, registraSerie: () => true, toSec: v => { const m = String(v).match(/^(\d+):(\d+)$/); return m ? +m[1] * 60 + +m[2] : +v || 0; },
    chiaveNome: n => require(path.join(www, "nomi-esercizi.js")).chiaveNomeEsercizio(n) };
  ctx.chiaveEsercizio = ex => ex.ms > 1 ? ctx.chiaveNome(ex.nome) + " #" + ex.ms : ctx.chiaveNome(ex.nome);
  vm.createContext(ctx);
  vm.runInContext(codice.replace(/^  let ultimiPerGiorno[^\n]*\n/m, "") + "\nthis.suggSets=suggSets; this.isUnilat=isUnilat; ricalcolaUltimi();", ctx);
  return ctx;
}
const giorno = (titolo, esercizi) => ({ titolo, esercizi });
const sett = (n, g, fase = "") => ({ n, fase, giorni: [g] });
const seduta = (settimana, titolo, nome, sets, ts, extra = {}) => ({ ts, prog: "P", settimana, giorno: 0, titolo,
  esercizi: [{ nome, ...extra, sets: sets.map(([kg, reps, rir], slot) => ({ kg, reps, rir, slot })) }] });
const kg = sg => JSON.parse(JSON.stringify(sg.sets.map(s => s && s.kg)));

test("scarico 8-10 → 15-20: carico ricalcolato, mai quello della settimana pesante", () => {
  const PROGRAMMA = { nome: "P", settimane: [
    sett(1, giorno("Upper", [{ nome: "Panca piana", serie: "3", reps: "8-10", rir: 1 }])),
    sett(2, giorno("Upper", [{ nome: "Panca piana", serie: "2", reps: "15-20", rir: 3 }]), "Scarico")] };
  const m = motore({ PROGRAMMA, settCorr: 1, sessioni: [seduta(1, "Upper", "Panca piana", [[100, 9, 1], [100, 9, 1], [100, 8, 1]], 1)] });
  const sg = m.suggSets(PROGRAMMA.settimane[1].giorni[0].esercizi[0]);
  assert.equal(sg.mode, "cambio");
  assert.deepEqual(kg(sg), [77.5, 77.5]);
  assert.match(sg.head, /8-10 → 15-20/);
});

test("dopo lo scarico (stesso titolo, come l'importatore) si riparte dalla settimana allenante", () => {
  const ex = { nome: "Chest press", serie: "3", reps: "12-15", rir: 1 };
  const PROGRAMMA = { nome: "P", settimane: [sett(1, giorno("Upper", [ex])),
    sett(2, giorno("Upper", [{ ...ex, serie: "2", reps: "15-20", rir: 3 }]), "Scarico"), sett(3, giorno("Upper", [ex]))] };
  const m = motore({ PROGRAMMA, settCorr: 2, sessioni: [
    seduta(1, "Upper", "Chest press", [[50, 14, 1], [50, 14, 1], [50, 13, 1]], 1),
    seduta(2, "Upper", "Chest press", [[40, 18, 3], [40, 18, 3]], 2)] });
  const sg = m.suggSets(ex);
  assert.notEqual(sg.mode, "cambio");
  assert.deepEqual(kg(sg), [50, 52.5, 50]);
});

test("scarico con lo stesso range: nessun aumento", () => {
  const ex = { nome: "Chest press", serie: "3", reps: "12-15", rir: 1 };
  const PROGRAMMA = { nome: "P", settimanane: 0, settimane: [sett(1, giorno("Upper", [ex])), sett(2, giorno("Upper", [{ ...ex, serie: "2" }]), "Scarico")] };
  const m = motore({ PROGRAMMA, settCorr: 1, sessioni: [seduta(1, "Upper", "Chest press", [[50, 15, 1], [50, 14, 1], [50, 13, 1]], 1)] });
  const sg = m.suggSets(PROGRAMMA.settimane[1].giorni[0].esercizi[0]);
  assert.ok(sg.sets.every(s => s.dir !== "up" && s.kg <= s.lkg));
});

test("RIR che cambia di 2 (bersaglio salvato nella seduta) → carico più basso", () => {
  const ex = { nome: "Chest press", serie: "3", reps: "12-15", rir: 3 };
  const PROGRAMMA = { nome: "Nuova", settimane: [sett(1, giorno("Upper", [ex]))] };
  const m = motore({ PROGRAMMA, settCorr: 0, sessioni: [seduta(1, "Upper", "Chest press", [[60, 13, 1], [60, 12, 1], [60, 12, 1]], 1, { target: { reps: "12-15", rir: 1 } })] });
  const sg = m.suggSets(ex);
  assert.equal(sg.mode, "cambio");
  assert.ok(sg.sets.every(s => s.kg < 60));
});

test("storico senza bersaglio: le ripetizioni fatte fuori range fanno ricalcolare, con tetto +10% verso il basso di reps", () => {
  const ex = { nome: "Leg press", serie: "3", reps: "6-8", rir: 2 };
  const m = motore({ PROGRAMMA: { nome: "Nuova", settimane: [sett(1, giorno("Gambe", [ex]))] }, settCorr: 0,
    sessioni: [{ ...seduta(3, "Gambe", "Leg press", [[50, 12], [50, 12], [50, 11]], 1), prog: "CoachPlus" }] });
  const sg = m.suggSets(ex);
  assert.equal(sg.mode, "cambio");
  assert.ok(sg.sets.every(s => s.kg > 50 && s.kg <= 55));
});

test("unilaterale: ogni lato ricalcolato col suo carico", () => {
  const ex = { nome: "Affondi bulgari", serie: "2", reps: "8-10", rir: 1 };
  const PROGRAMMA = { nome: "P", settimane: [sett(1, giorno("Gambe", [ex])), sett(2, giorno("Gambe", [{ ...ex, reps: "15-20", rir: 3 }]), "Scarico")] };
  const m = motore({ PROGRAMMA, settCorr: 1, sessioni: [seduta(1, "Gambe", "Affondi bulgari", [[20, 10, 1], [17.5, 9, 1], [20, 9, 1], [17.5, 8, 1]], 1, { uni: true, lati: ["DX", "SX", "DX", "SX"] })] });
  assert.deepEqual(kg(m.suggSets(PROGRAMMA.settimane[1].giorni[0].esercizi[0])), [15, 12.5, 15, 12.5]);
});

test("niente «+1 rep»: serie col carico nuovo troppo sotto → si torna al carico di prima", () => {
  const ex = { nome: "Lat machine", serie: "3", reps: "10-12", rir: 1 };
  const PROGRAMMA = { nome: "P", settimane: [sett(1, giorno("Upper", [ex])), sett(2, giorno("Upper", [ex]))] };
  const m = motore({ PROGRAMMA, settCorr: 1, sessioni: [seduta(1, "Upper", "Lat machine", [[50, 11, 1], [55, 8, 1], [50, 10, 1]], 1)] });
  const sg = m.suggSets(ex);
  assert.deepEqual(kg(sg), [50, 50, 50]);
  assert.ok(sg.sets.every(s => s.dir !== "push" && !/rep in più|punta|chiudi le ripetizioni/.test(s.why)));
  assert.doesNotMatch(html, /dir:'push'/);
});

test("unilaterali: le regole sul nome vincono sul segno dell'importatore", () => {
  const m = motore({ PROGRAMMA: { nome: "P", settimane: [sett(1, giorno("X", []))] }, settCorr: 0, sessioni: [] });
  assert.equal(m.isUnilat({ nome: "Abduttori macchinario in piedi", reps: "12-15", unilaterale: true }), false);
  assert.equal(m.isUnilat({ nome: "Alzate Laterali al Cavo Basso, in Piedi", reps: "12-15", unilaterale: false }), true);
  assert.equal(m.isUnilat({ nome: "Alzate laterali ai cavi", reps: "12-15" }), false);
  assert.equal(m.isUnilat({ nome: "Alzate laterali al cavo basso", reps: "12-15", note: "a due braccia" }), false);
});

test("le sedute nuove salvano bersaglio e scarico", () => {
  assert.match(html, /o\.target=\{reps:ex\.repsSerie\?null:String\(ex\.reps\?\?''\), repsSerie:ex\.repsSerie\|\|null, rir:ex\.rir\?\?null\};/);
  assert.match(html, /scarico:oggiScarico\(\), giorno:day,/);
});

const NOTA_REM = "Prima serie con il carico della volta scorsa. Nella seconda aumenta il peso: se chiudi le ripetizioni, segnalo come nuovo carico. Terza e quarta con il carico della prima serie: è lì, con la fatica addosso, che capisci se il carico nuovo è davvero tuo.";
const dueSett = (ex1, ex2, sets) => motore({ PROGRAMMA: { nome: "P", settimane: [sett(1, giorno("Upper", [ex1])), sett(2, giorno("Upper", [ex2]))] }, settCorr: 1,
  sessioni: [seduta(1, "Upper", ex1.nome, sets, 1)] });

test("nota del rematore (screen 15/12): terza e quarta col carico della prima, mai più su", () => {
  const ex = { nome: "Rematore petto in appoggio", serie: "4", reps: "10-12", rir: 1, note: NOTA_REM };
  const m = dueSett(ex, ex, [[17.5, 10, 1], [18.75, 9, 1], [17.5, 8, 1], [16.25, 9, 1]]);
  assert.deepEqual(kg(m.suggSets(ex)), [17.5, 18.75, 17.5, 17.5]);
  const ex8 = { ...ex, reps: "8-10" };
  assert.deepEqual(kg(dueSett(ex8, ex8, [[17.5, 10, 1], [18.75, 9, 1], [17.5, 8, 1], [16.25, 9, 1]]).suggSets(ex8)), [18.75, 20, 18.75, 18.75]);
});

test("note dei blocchi: seconda e terza sul carico nuovo / tutte al carico nuovo / sale solo la seconda", () => {
  const L = { nome: "Lat pulldown", serie: "3", reps: "8-10", rir: 1 };
  const ultima = [[50, 10, 1], [55, 9, 1], [50, 9, 1]];
  assert.deepEqual(kg(dueSett(L, { ...L, note: "Questa settimana seconda e terza serie sul carico nuovo, la prima resta sul base." }, ultima).suggSets({ ...L, note: "Questa settimana seconda e terza serie sul carico nuovo, la prima resta sul base." })), [50, 55, 55]);
  const tutte = { ...L, note: "Settimana di consolidamento: tutte le serie sul carico nuovo, prima compresa." };
  assert.deepEqual(kg(dueSett(L, tutte, ultima).suggSets(tutte)), [55, 55, 55]);
  const sale = { ...L, note: "Anche oggi sale solo la seconda serie." };
  assert.deepEqual(kg(dueSett(L, sale, [[50, 10, 1], [50, 10, 1], [50, 9, 1]]).suggSets(sale)), [50, 52.5, 50]);
});

test("top set sale e back-off resta (scatto dei manubri da 2 kg)", () => {
  const ex = { nome: "Spinte manubri 30", serie: "3", reps: "1 x 6-8 - 2 x 10-12", repsSerie: ["6-8", "10-12", "10-12"], rir: 1, step: 2,
    note: "MADRE. SALE IL TOP SET. Se in taratura l'hai chiuso a 8 pulite, aggiungi lo scatto minimo e portalo fino in fondo. Il back-off resta dov'era." };
  assert.deepEqual(kg(dueSett(ex, ex, [[40, 8, 1], [32, 12, 1], [32, 11, 1]]).suggSets(ex)), [42, 32, 32]);
});

test("curl alternato (screen 15/12): slot insieme e carico che sale, non «↓ 12 kg»", () => {
  const ex = { nome: "Curl alternato con manubri da seduto", serie: "3", reps: "6-8", rir: 1, step: 2, unilaterale: true, note: "Serie pesanti e pure. Macina chili, non reps." };
  const m = motore({ PROGRAMMA: { nome: "P2", settimane: [sett(1, giorno("Braccia", [ex]))] }, settCorr: 0,
    sessioni: [{ ...seduta(1, "Braccia", ex.nome, [[12.5, 11, 1], [12.5, 11, 1], [12.5, 11, 1], [12.5, 11, 1], [12.5, 9, 1], [12.5, 9, 1]], 1, { uni: true, lati: ["DX", "SX", "DX", "SX", "DX", "SX"] }), prog: "vecchia" }] });
  assert.equal(m.isUnilat(ex), false);
  assert.deepEqual(kg(m.suggSets(ex)), [14.5, 14.5, 14.5]);
});
