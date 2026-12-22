// Logo LP e schermata di avvio nel colore scelto dal cliente.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const A = require("../www/avvio.js");

test("ogni colore dell'app dà un logo leggibile sul proprio fondo", () => {
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
  const contrasto = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const palette = [...read("www/athlete.html").match(/const ACCENTI=\[[\s\S]*?\];/)[0].matchAll(/hex:'(#[0-9A-F]{6})'/g)].map((m) => m[1]);
  assert.equal(palette.length, 6);
  for (const hex of palette) {
    const c = A.colori(hex);
    assert.equal(c.fondo, hex);
    assert.ok(contrasto(hex, c.l) >= 2, `L su ${hex}`);
    assert.ok(contrasto(hex, c.p) >= 3, `P su ${hex}`);
    assert.ok(contrasto(c.l, c.p) >= 3, `L e P distinte su ${hex}`);
  }
  assert.equal(A.colori("javascript:1").fondo, "#12C7A2");
});

test("l'avvio continua da una pagina all'altra e si vede una volta per apertura", () => {
  assert.equal(A.trascorso(null, 1e12), 0);
  assert.equal(A.trascorso(String(1e12 - 900), 1e12), 900);
  assert.equal(A.trascorso(String(1e12 - 60000), 1e12), 0);
  assert.equal(A.trascorso("fatto", 1e12), null);
});

test("pagine collegate, colore salvato solo con un account noto, manifest senza riquadro", () => {
  for (const f of ["index", "athlete", "coach"]) {
    const html = read(`www/${f}.html`);
    assert.match(html, /<body>\r?\n<script src="avvio\.js\?v=[^"]+"><\/script>/);
    assert.doesNotMatch(html, /<rect x="5\.5" y="7" width="3" height="10"/);
  }
  assert.match(read("www/athlete.html"), /LippolisAvvio\?\.colore\(scelto, ACCOUNT_UID!=='anonymous'\)/);
  assert.match(read("www/coach.html"), /LippolisAvvio\?\.colore\(hex, true\)/);
  const m = JSON.parse(read("www/manifest.webmanifest"));
  assert.equal(m.background_color, "#12C7A2");
  const js = read("www/avvio.js");
  assert.match(js, /prefers-reduced-motion/);
  assert.doesNotMatch(js, /infinite|font-weight:(700|800|900)/);
});
