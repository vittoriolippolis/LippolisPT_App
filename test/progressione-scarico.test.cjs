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
    ultimiPesi: {}, ultimiPerGiorno: {}, nomiUltimi: {}, ultimiNormali: {}, perGiornoNormali: {}, storicoNormali: {},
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

// ---- Dicembre 2026: il carico suggerito deve dire la stessa cosa della nota ----
const BASE = { nome: "Pendulum squat", serie: "3", reps: "8-10", rir: 1 };
const conNota = (note, sets, extra = {}) => { const oggi = { ...BASE, ...extra, note }; return dueSett({ ...BASE, ...extra }, oggi, sets).suggSets(oggi); };

test("«seconda e terza con un peso più alto» e «solo la prima resta alla base»", () => {
  assert.deepEqual(kg(conNota("Prima serie con il carico della volta scorsa, seconda e terza con un peso più alto.", [[60, 10], [62.5, 8], [60, 9]])), [60, 62.5, 62.5]);
  assert.deepEqual(kg(conNota("Solo la prima serie resta alla base: seconda e terza al carico nuovo.", [[60, 10], [60, 10], [60, 9]])), [60, 62.5, 62.5]);
});

test("«carico più alto che hai chiuso»: non conta una serie più pesante ma fallita", () => {
  assert.deepEqual(kg(conNota("Tutte e tre le serie con il carico più alto che hai chiuso finora.", [[60, 10], [62.5, 9], [65, 5]])), [62.5, 62.5, 62.5]);
});

test("70% dei carichi abituali e carico scritto in chili, anche al primo utilizzo", () => {
  const sg = conNota("Settimana di scarico: circa il 70% dei carichi abituali.", [[100, 10], [100, 9], [100, 8]], {});
  assert.deepEqual(kg(sg), [70, 70, 70]);
  const ex = { nome: "Stacchi tesi manubri", serie: "2", reps: "10-12", rir: 2, note: "Carico di lavoro: 22 kg per manubrio, non oltre." };
  const m = motore({ PROGRAMMA: { nome: "P", settimane: [sett(1, giorno("Gambe", [ex]))] }, settCorr: 0, sessioni: [] });
  assert.deepEqual(kg(m.suggSets(ex)), [22, 22]);
});

test("top set: sale solo a 7 reps; bake off con la seconda serie più pesante", () => {
  const TB = { nome: "Spinte in alto con manubri", reps: "1 x 5-7 - 2 x 10-12", repsSerie: ["5-7", "10-12", "10-12"] };
  const nota = "Se nel top set hai già chiuso 7 reps sali di uno scatto, altrimenti stesso carico e una rep in più. Nel bake off la seconda serie più pesante della prima.";
  assert.deepEqual(kg(conNota(nota, [[40, 7], [30, 12], [30, 11]], TB)), [42, 30, 32]);
  assert.deepEqual(kg(conNota(nota, [[40, 6], [30, 12], [30, 11]], TB)), [40, 30, 32]);
  // Nota uguale tutte le settimane: «se nel primo set chiudi 7 reps, la volta dopo si sale».
  const dopo = "Top set e bake off: riparti dal carico che conosci e se nel primo set chiudi 7 reps, la volta dopo si sale.";
  assert.deepEqual(kg(conNota(dopo, [[40, 7], [30, 12], [30, 11]], TB)), [42, 30, 30]);
  assert.deepEqual(kg(conNota(dopo, [[40, 6], [30, 12], [30, 11]], TB)), [40, 30, 30]);
});

test("«chiuse 12 reps in tutte le serie, la volta dopo si sale» vale per la seduta dopo", () => {
  const ex1 = { nome: "Lat machine", serie: "3", reps: "10-12", rir: 1, note: "Chiuse 12 reps in tutte e tre le serie, la volta dopo il carico sale." }, ex2 = { ...ex1, note: "Petto alto." };
  assert.deepEqual(kg(dueSett(ex1, ex2, [[50, 12], [50, 12], [50, 12]]).suggSets(ex2)), [52.5, 52.5, 52.5]);
  assert.deepEqual(kg(dueSett(ex1, ex2, [[50, 12], [50, 12], [50, 11]]).suggSets(ex2)), [50, 50, 50]);
});

test("prima serie sotto il range: non si aumenta; molto sotto: si scende", () => {
  assert.deepEqual(kg(conNota("", [[60, 7], [60, 6], [60, 6]])), [60, 60, 60]);
  assert.deepEqual(kg(conNota("", [[60, 4], [60, 4], [60, 3]])), [56.25, 56.25, 56.25]);
});

test("stesso esercizio due volte a settimana: «la volta scorsa» è l'ultima seduta, non lo stesso giorno", () => {
  const nota = "Tre serie con lo stesso carico della volta scorsa.", ex = { ...BASE, note: nota };
  const PROGRAMMA = { nome: "P", settimane: [1, 2].map(n => ({ n, fase: "", giorni: [giorno("A", [ex]), giorno("B", [ex])] })) };
  const s1 = seduta(1, "A", BASE.nome, [[60, 10], [60, 10], [60, 10]], 1), s2 = { ...seduta(1, "B", BASE.nome, [[65, 9], [65, 9], [65, 8]], 2), giorno: 1 };
  assert.deepEqual(kg(motore({ PROGRAMMA, settCorr: 1, sessioni: [s1, s2] }).suggSets(ex)), [65, 65, 65]);
  // Bersagli diversi nei due giorni: ogni giorno segue la sua strada.
  const altro = { ...ex, reps: "15-20" };
  const P2 = { nome: "P", settimane: [1, 2].map(n => ({ n, fase: "", giorni: [giorno("A", [ex]), giorno("B", [altro])] })) };
  assert.deepEqual(kg(motore({ PROGRAMMA: P2, settCorr: 1, sessioni: [s1, { ...s2, esercizi: [{ ...s2.esercizi[0], sets: s2.esercizi[0].sets.map(x => ({ ...x, kg: 45, reps: 18 })) }] }] }).suggSets(ex)), [60, 60, 60]);
});

test("serie interrotte: carico da 8 reps, e non falsano le serie normali la volta dopo", () => {
  const tec = [null, null, { t: "interrotte", blocchi: 2, reps: 5, testo: "Serie interrotte · 3×5" }];
  const ex = { nome: "Leg curl sdraiato", serie: "3", reps: "10-12", rir: 1, note: "" }, conTec = { ...ex, tecniche: tec };
  const a = kg(dueSett(ex, conTec, [[50, 12, 1], [50, 11, 1], [50, 11, 1]]).suggSets(conTec));
  assert.deepEqual(a.slice(0, 2), [50, 52.5]); assert.ok(a[2] > 50 && a[2] <= 57.5, String(a[2]));
  const m = dueSett(conTec, ex, [[50, 12, 1], [52.5, 11, 1], [55, 5, 0]]);
  m.sessioni[0].esercizi[0].sets[2].tecnica = "interrotte"; vm.runInContext("ricalcolaUltimi()", m);
  assert.deepEqual(kg(m.suggSets(ex)), [50, 52.5, 52.5]);
});

test("41,25 kg è un decimale, 30,20 resta un drop; le serie già salvate male si leggono giuste", () => {
  const ex = { ...BASE, note: "Stesso carico della volta scorsa." };
  const m = dueSett(BASE, ex, [[41, 10], [41, 9], [41, 9]]);
  assert.deepEqual([...vm.runInContext('partiKg("41,25")', m)], [41.25]);
  assert.deepEqual([...vm.runInContext('partiKg("102,50")', m)], [102.5]);
  assert.deepEqual([...vm.runInContext('partiKg("30,20")', m)], [30, 20]);
  assert.deepEqual([...vm.runInContext('partiKg("40,25", true)', m)], [40, 25]);
  assert.deepEqual([...vm.runInContext('partiKg("41,25", true)', m)], [41.25]);
  m.sessioni[0].esercizi[0].sets.forEach(x => { x.kgTesto = "41 / 25"; });
  m.sessioni.splice(0, 1, ...require(path.join(www, "allinea-scheda.js")).sanaSedute(m.sessioni).sessioni); vm.runInContext("ricalcolaUltimi()", m);
  assert.deepEqual(kg(m.suggSets(ex)), [41.25, 41.25, 41.25]);
});

test("scatto: 2 kg solo con i manubri, 1,25 kg per il resto anche se la scheda importata dice 2,5", () => {
  const m = motore({ PROGRAMMA: { nome: "P", settimane: [sett(1, giorno("X", []))] }, settCorr: 0, sessioni: [] });
  const st = nome => vm.runInContext(`stepOf(${JSON.stringify({ nome, step: 2.5 })})`, m);
  assert.deepEqual(["Curl con manubri", "Hammer curl", "Leg curl sdraiato", "Hammer curl ai cavi", "Panca piana"].map(st), [2, 2, 1.25, 1.25, 1.25]);
});
