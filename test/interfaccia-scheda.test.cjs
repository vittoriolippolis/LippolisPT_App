const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.resolve(__dirname, "../www/athlete.html"), "utf8");

test("aspetti della scheda: elenco, anteprime e salvataggio", () => {
  const blocco = html.match(/const INTERFACCE=\[([\s\S]*?)\];/);
  assert.ok(blocco, "manca INTERFACCE");
  const voci = [...blocco[1].matchAll(/id:'([a-z]+)'[\s\S]*?img:'([^']+)'/g)].map(m => ({ id: m[1], img: m[2] }));
  assert.deepEqual(voci.map(v => v.id), ["video", "classica"]);
  for (const v of voci) for (const tema of ["chiaro", "scuro"]) {
    assert.ok(fs.existsSync(path.resolve(__dirname, "../www", `${v.img}-${tema}.jpg`)), `manca anteprima ${v.img}-${tema}`);
  }
  assert.equal((html.match(/tema, interfaccia, ultimaSeduta, accento,/g) || []).length, 2, "interfaccia va salvata con tema e accento");
  assert.match(html, /INTERFACCE\.some\(x=>x\.id===d\.interfaccia\)/);
  assert.match(html, /class="if-grid" role="radiogroup"/);
});

test("card con anteprima: video 3:4, riquadro sempre presente, niente barra Esecuzione", () => {
  assert.match(html, /\.exm-thumb\{[^}]*aspect-ratio:3\/4/);
  assert.match(html, /\$\{nuova\?'':duo\}/);
  assert.match(html, /Video in arrivo/);
  const fn = html.match(/function repsRighe\(t\)\{([\s\S]*?)\n  \}/);
  const repsRighe = new Function("t", fn[1]);
  assert.equal(repsRighe("1 x 6-8 - 2 x 10-12"), "1×6–8\n2×10–12");
  assert.equal(repsRighe("10-12"), "10–12");
  assert.equal(repsRighe("8 per lato"), "8 per lato");
});
