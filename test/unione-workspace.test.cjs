// PC e telefono aperti insieme: nessuno dei due cancella il lavoro dell'altro.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const M = import(pathToFileURL(path.join(__dirname, "..", "www", "src", "unione-workspace.mjs")).href);
const p = (id, x = {}) => ({ id, nome: "Scheda " + id, weeks: [{ nome: "S1", giorni: [{ nome: "A", esercizi: [{ nome: "Squat", serie: "3", note: "" }, { nome: "Panca", serie: "3", note: "" }] }] }], ...x });
const con = (o, f) => { const c = structuredClone(o); f(c); return c; };

test("modifiche in punti diversi della stessa scheda: restano tutte e due", async () => {
  const { unisciElenco } = await M, base = [p("1")];
  const pc = [con(base[0], (x) => { x.weeks[0].giorni[0].esercizi[0].serie = "4"; })], tel = [con(base[0], (x) => { x.weeks[0].giorni[0].esercizi[1].note = "Panca 30"; })];
  const [r] = unisciElenco(base, pc, tel);
  assert.equal(r.weeks[0].giorni[0].esercizi[0].serie, "4");
  assert.equal(r.weeks[0].giorni[0].esercizi[1].note, "Panca 30");
});

test("stesso punto cambiato da tutti e due: si tiene anche l'altra versione come copia", async () => {
  const { unisciElenco } = await M, base = [p("1")];
  const r = unisciElenco(base, [p("1", { nome: "PC" })], [p("1", { nome: "Telefono" })], { copia: (v) => ({ ...v, id: "copia" }) });
  assert.deepEqual(r.map((x) => [x.id, x.nome]), [["1", "PC"], ["copia", "Telefono"]]);
  const agg = unisciElenco(base, [con(base[0], (x) => x.weeks[0].giorni[0].esercizi.push({ nome: "A" }))], [con(base[0], (x) => x.weeks[0].giorni[0].esercizi.pop())], { copia: (v) => ({ ...v, id: "copia" }) });
  assert.equal(agg.length, 2);
});

test("aggiunte ed eliminazioni: una scheda eliminata altrove non torna, se qui non è stata toccata", async () => {
  const { unisciElenco } = await M, base = [p("1"), p("2"), p("3")];
  const mio = [p("1"), p("2", { nome: "Cambiata qui" }), p("3"), p("4")], suo = [p("3"), p("5")];
  assert.deepEqual(unisciElenco(base, mio, suo).map((x) => x.id), ["2", "3", "4", "5"]);
  assert.deepEqual(unisciElenco(base, [p("2")], base).map((x) => x.id), ["2"]);
});

test("esercizi modificati, ricette e preferenze si uniscono voce per voce", async () => {
  const { unisci } = await M;
  const base = { exerciseEdits: { a: { nome: "A" } }, recipes: [{ id: "r1", title: "Pane" }], preferences: {} };
  const mio = { exerciseEdits: { a: { nome: "A" }, b: { nome: "B" } }, recipes: [{ id: "r1", title: "Pane" }], preferences: { blurPhotos: true } };
  const suo = { exerciseEdits: { a: { nome: "A", descrizione: "dal telefono" } }, recipes: [{ id: "r1", title: "Pane" }, { id: "r2", title: "Riso" }], preferences: {} };
  assert.deepEqual(unisci(base, mio, suo), { exerciseEdits: { a: { nome: "A", descrizione: "dal telefono" }, b: { nome: "B" } }, recipes: [{ id: "r1", title: "Pane" }, { id: "r2", title: "Riso" }], preferences: { blurPhotos: true } });
});

test("la scheda aperta resta lo stesso oggetto dopo l'unione", async () => {
  const { aggiornaSulPosto } = await M, aperta = p("1"), ex = aperta.weeks[0].giorni[0].esercizi[0];
  aggiornaSulPosto(aperta, con(aperta, (x) => { x.weeks[0].giorni[0].esercizi[0].note = "nuova"; }));
  assert.equal(aperta.weeks[0].giorni[0].esercizi[0], ex); assert.equal(ex.note, "nuova");
});
