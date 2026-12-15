const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.resolve(__dirname, "../www/athlete.html"), "utf8");
const fn = (name) => {
  const linea = html.match(new RegExp(`\\n  ((?:const ${name}=|function ${name}\\()[^\\n]*)\\n`));
  if (linea && (linea[1].startsWith("const") || /\}\s*$/.test(linea[1]) && (linea[1].match(/\{/g) || []).length === (linea[1].match(/\}/g) || []).length)) return linea[1];
  const m = html.match(new RegExp(`  function ${name}\\([^)]*\\)\\{[\\s\\S]*?\\n  \\}`)); assert.ok(m, name); return m[0];
};

test("abduttori e adduttori al macchinario non sono mai unilaterali", () => {
  const ctx = {}; new Function("ctx", `${fn("RX_UNILAT")};${fn("RX_BILAT")};${fn("RX_REPS_LATO")};${fn("RX_NOTA_UNILAT")};${fn("RX_MAI_UNILAT")};${fn("RX_ALTERNATO")};${fn("RX_SEMPRE_UNILAT")};${fn("isUnilat")};ctx.isUnilat=isUnilat;`)(ctx);
  assert.equal(ctx.isUnilat({ nome: "Abduttori macchinario in piedi", reps: "12-15", note: "RICORDA: il recupero è tra una gamba e l'altra." }), false);
  assert.equal(ctx.isUnilat({ nome: "Adductor machine", reps: "12" }), false);
  assert.equal(ctx.isUnilat({ nome: "Affondi bulgari", reps: "10" }), true);
});

test("la nota con lo stesso carico su tutte le serie viene riconosciuta", () => {
  const ctx = {}; new Function("ctx", `${fn("RX_CARICO_UNICO")};${fn("caricoUnicoDaNota")};ctx.f=caricoUnicoDaNota;`)(ctx);
  assert.equal(ctx.f("Tutte e tre le serie con il carico nuovo che hai segnato."), true);
  assert.equal(ctx.f("Stesso carico su tutte le serie."), true);
  assert.equal(ctx.f("Prima serie pesante, poi scala il carico."), false);
});

test("durata stimata realistica e arrotondata ai 5 minuti", () => {
  const ctx = {};
  const src = `${fn("RX_UNILAT")};${fn("RX_BILAT")};${fn("RX_REPS_LATO")};${fn("RX_NOTA_UNILAT")};${fn("RX_MAI_UNILAT")};${fn("RX_ALTERNATO")};${fn("RX_SEMPRE_UNILAT")};${fn("isUnilat")};
    const REC_MAX_UNILAT=60; ${fn("toSec")}; ${fn("recEff")}; ${fn("secondiTarget")}; ${fn("stimaMinuti")}; ctx.f=stimaMinuti;`;
  new Function("ctx", src)(ctx);
  const ex = (rec) => ({ nome: "Lat machine", serie: 3, reps: "8-10", rec: String(rec) });
  const sei = ctx.f({ esercizi: Array.from({ length: 6 }, () => ex(120)) });
  assert.ok(sei >= 50, `6 esercizi × 3 serie con 2' di recupero: ${sei} min`);
  assert.equal(sei % 5, 0);
});

test("seduta in corso in cima, volume nelle sedute concluse e riepilogo", () => {
  assert.match(html, /function afterChange\(ex, st, cardEl\)\{ ultimaSeduta=/);
  assert.match(html, /if\(dayStarted\(u\.i\)&&!giornoFatto\(u\.i\)\) ripresa=u;/);
  assert.match(html, /kg sollevati<\/b>/);
  assert.match(html, /trofeoHTML\(saved\)/);
  assert.match(html, /prefers-reduced-motion:reduce\)\{\.festa-cor\{display:none;\}/);
});
