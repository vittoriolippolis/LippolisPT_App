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
  const a = JSON.parse(read("www/manifest-android.webmanifest")), js = read("www/avvio.js");
  const prima = js.match(/PRIMA = "(#\w+)"/)[1];
  for (const x of [m.background_color, m.theme_color, a.background_color, a.theme_color, a.color_scheme_dark.background_color, a.color_scheme_dark.theme_color]) assert.equal(x, prima);
  assert.deepEqual([a.id, a.start_url, a.scope, a.name], [m.id, m.start_url, m.scope, m.name]);
  assert.match(js, /av-ombra\{from\{opacity:0\}/);
  assert.match(js, /prefers-reduced-motion/);
  assert.doesNotMatch(js, /infinite|font-weight:(700|800|900)/);
});

// Stessa scelta di Chrome (ManifestIconSelector::FindBestMatchingIcon): 83 dp per l'icona sulla Home, 192 dp per l'avvio.
function scegli(icone, ideale, minimo) {
  let scelta = null, best = -Infinity;
  for (const i of icone.filter((x) => x.purpose === "maskable")) {
    const h = Number(i.sizes.split("x")[1]), d = h - ideale;
    if (h < minimo || (d < 0 && best > 0)) continue;
    if (best === -Infinity || (d > 0 && best < 0) || Math.abs(d) <= Math.abs(best)) { best = d; scelta = i.src; }
  }
  return scelta;
}
test("Android: logo LP sulla Home, nessuna icona ferma all'avvio, su ogni densità di schermo", () => {
  const { icons } = JSON.parse(read("www/manifest-android.webmanifest"));
  for (const d of [2, 2.25, 2.625, 2.75, 3, 3.25, 3.5, 3.75, 4]) {
    assert.match(scegli(icons, Math.round(83 * d), 83), /^icon-maskable-336/, `Home ${d}`);
    assert.match(scegli(icons, Math.round(192 * d), Math.round(144 * d)), /^avvio-vuoto/, `avvio ${d}`);
  }
  for (const i of [...icons, ...JSON.parse(read("www/manifest.webmanifest")).icons]) {
    const png = fs.readFileSync(path.join(__dirname, "..", "www", i.src.split("?")[0]));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, i.sizes, i.src);
  }
  assert.ok(!JSON.parse(read("www/manifest.webmanifest")).icons.some((i) => /vuoto/.test(i.src)), "gli altri browser non vedono l'icona vuota");
});
