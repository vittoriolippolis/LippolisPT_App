// Tema natalizio «Prima neve»: date, finestre, lucine, e nessun effetto fuori periodo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const www = path.join(__dirname, "..", "www");
const N = require(path.join(www, "natale.js"));
const html = fs.readFileSync(path.join(www, "athlete.html"), "utf8"), css = fs.readFileSync(path.join(www, "natale.css"), "utf8");
const conta = (s, re) => (s.match(re) || []).length;

test("dal 24 dicembre (nel 2026 dal 22) al 6 gennaio compresi, ogni anno", () => {
  const casi = [["2026-12-21T23:59:59", null], ["2026-12-22T00:00:00", 2026], ["2027-12-23T23:59:59", null], ["2026-12-24T00:00:00", 2026], ["2026-12-31T23:00:00", 2026], ["2027-01-06T23:59:59", 2026], ["2027-01-07T00:00:00", null], ["2027-12-25T12:00:00", 2027], ["2027-06-10T12:00:00", null]];
  for (const [d, atteso] of casi) assert.equal(N.stagione(new Date(d)), atteso, d);
});

test("una finestra per seduta; stella solo a settimana completa", () => {
  assert.deepEqual([conta(N.scena(4, 3), /nt-fin/g), conta(N.scena(4, 3), /nt-fin on/g), /nt-stella/.test(N.scena(4, 3))], [4, 3, false]);
  assert.match(N.scena(4, 4), /nt-stella/);
  assert.match(N.scena(4, 2, true), /nt-fin on nuova/);
  for (let n = 1; n <= 7; n++) { const s = N.scena(n, 0); assert.equal(conta(s, /class="nt-fin/g), n); assert.doesNotMatch(s, /NaN|undefined/); }
});

test("una lucina per serie, su più file se sono tante", () => {
  assert.deepEqual([conta(N.luci(12, 2), /class="nt-luce/g), conta(N.luci(12, 2), /nt-luce on/g)], [12, 2]);
  assert.equal(conta(N.luci(28, 28), /nt-luce on/g), 28);
  assert.equal(N.luci(0, 0), "");
});

test("fiocco del recupero e frase finale", () => {
  assert.deepEqual(N.rami(100), [1, 1, 1, 1, 1, 1]);
  assert.ok(N.rami(50).filter((o) => o === 1).length === 3);
  assert.equal(N.fraseFine(4, 4), "Settimana completa: tutte le luci accese");
  assert.equal(N.fraseFine(1, 4), "1 seduta su 4: una finestra in più accesa");
});

test("fuori periodo non cambia niente: regole sotto html[data-natale] o classi nt-", () => {
  const regole = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, "").replace(/@media[^{]+\{/g, "");
  for (const m of regole.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const sel of m[1].split(/,(?![^(]*\))/)) assert.match(sel.trim(), /^(html\[data-natale\]|\.nt-)/);
});

test("colore e tema del cliente restano salvati; si spegne dal Profilo", () => {
  assert.match(html, /colore\(scelto, ACCOUNT_UID/);
  assert.equal(conta(html, /ultimaSeduta, accento, senzaNatale,/g), 2);
  assert.match(html, /id="pfNatale"/);
});

test("prova dal Profilo: solo sul dispositivo del PT, resta riaprendo l'app e scade il giorno dopo", () => {
  const vm = require("node:vm"), codice = fs.readFileSync(path.join(www, "natale.js"), "utf8");
  const mem = {}, localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const apri = () => { const window = { location: { search: "" }, localStorage }; vm.runInNewContext(codice, { window, document: {}, URLSearchParams }); return window.LippolisNatale; };
  const luglio = new Date("2026-07-10T12:00:00");
  assert.equal(apri().dispositivoPT(), false);
  mem.lpt_account_salvati = JSON.stringify({ a: { role: "coach" }, b: { role: "athlete" } });
  assert.equal(apri().dispositivoPT(), true);
  apri().provaTema("1");
  assert.equal(apri().corrente(luglio), 2026);
  mem["lpt-natale-prova"] = JSON.stringify({ v: "1", giorno: "Mon Jan 01 2024" });
  assert.equal(apri().corrente(luglio), null);
  assert.equal(mem["lpt-natale-prova"], undefined);
});

test("la foto del profilo in alto resta intera: il tema colora solo il tondo con le iniziali", () => {
  assert.match(css, /\.topbar \.avatar:not\(\.has-photo\)\{/);
  assert.doesNotMatch(css, /\.avatar\{/);
});

test("«Riduci movimento» (iPhone): la neve resta visibile, ferma", () => {
  const blocco = css.slice(css.indexOf("@media (prefers-reduced-motion:reduce)"));
  assert.doesNotMatch(blocco, /\.nt-neve\{[^}]*display:none/);
  assert.match(blocco, /\.nt-neve i\{top:var\(--y\)[^}]*!important/);
});

test("luci con alone: accese solo quelle fatte, identificativi mai doppi tra due scene", () => {
  assert.equal(conta(N.luci(12, 3), /url\(#nt\d+-[rovg]\)/g), 3);
  const id = (s) => [...s.matchAll(/radialGradient id="([^"]+)"/g)].map((m) => m[1]), tutti = [...id(N.scena(4, 1)), ...id(N.scena(4, 1)), ...id(N.filo())];
  assert.equal(new Set(tutti).size, tutti.length);
  for (const s of [N.scena(5, 2), N.luci(28, 9), N.filo()]) for (const [, x] of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(id(s).includes(x), x);
});

test("augurio del giorno", () => {
  const casi = { "2026-12-22": "Mancano 3 giorni a Natale", "2026-12-24": "Buona Vigilia", "2026-12-25": "Buon Natale", "2026-12-28": "Buone feste", "2027-01-01": "Buon anno", "2027-01-06": "Buona Epifania" };
  for (const [d, atteso] of Object.entries(casi)) assert.equal(N.augurio(new Date(d + "T12:00:00")), atteso);
});

test("il pulsante per iniziare si stacca dalla casa", () => {
  const pulsante = css.match(/\.hero \.hbtn\{[^}]*background:(#\w+)/)[1];
  assert.ok(!N.scena(4, 1).includes(pulsante));
  assert.notEqual(pulsante.toLowerCase(), "#0b1822");
});
