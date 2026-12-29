// Versione 2.0 «Vetro»: colori leggibili, foto pronte, stesse funzioni della 1.0.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const www = path.join(__dirname, "..", "www");
const read = (f) => fs.readFileSync(path.join(www, f), "utf8");
const V = require(path.join(www, "vetro.js"));
const athlete = read("athlete.html"), coach = read("coach.html"), login = read("index.html"), invito = read("invito.html");
const css = read("vetro.css"), cssPannello = read("vetro-coach.css");
const accenti = (html) => [...html.match(/const ACCENTI=\[[\s\S]*?\];/)[0].matchAll(/id:'([a-z]+)'[^}]*hex:'(#[0-9A-F]{6})'/g)].map((m) => [m[1], m[2]]);

test("ogni colore e ogni tema: testi, grigi e bottoni leggibili (almeno 4,5)", () => {
  const colori = [...accenti(athlete).map((a) => a[1]), "#8FE0EC"]; // anche il ghiaccio del tema natalizio
  assert.equal(colori.length, 7);
  for (const hex of colori) for (const scuro of [true, false]) {
    const t = V.tavolozza(hex, scuro), dove = `${hex} ${scuro ? "scuro" : "chiaro"}`;
    for (const fondo of ["--v-bg", "--v-p", "--v-p2", "--accent-soft", "--tinta-pagina"]) {
      assert.ok(V.contrasto(t["--v-t"], t[fondo]) >= 7, `testo su ${fondo} ${dove}`);
      assert.ok(V.contrasto(t["--accent-ink"], t[fondo]) >= 4.5, `accento su ${fondo} ${dove}`);
    }
    for (const fondo of ["--v-bg", "--v-p", "--v-p2", "--accent-soft"]) assert.ok(V.contrasto(t["--v-m"], t[fondo]) >= 4.5, `grigio su ${fondo} ${dove}`);
    assert.ok(V.contrasto(t["--on-accent"], t["--accent"]) >= 4.5, `testo sul bottone ${dove}`);
  }
});

test("Nero carbonio resta visibile anche sul tema chiaro", () => {
  assert.equal(V.effettivo("#E6E9EC", true), "#E6E9EC");
  assert.ok(V.contrasto(V.tavolozza("#E6E9EC", false)["--accent"], "#FFFFFF") > 7);
});

test("app e pannello usano lo stesso motore dei colori e gli stessi sei colori", () => {
  assert.deepEqual(accenti(athlete), accenti(coach));
  assert.match(athlete, /LippolisVetro\?\.applica\(N\?N\.ACCENTO:scelto, temaVisto\(\)==='scuro', accento, !N\)/);
  assert.match(coach, /LippolisVetro\?\.applica\(hex, scuro, aspetto\.accento\)/);
  for (const html of [athlete, coach, login]) assert.match(html, /<script src="vetro\.js\?v=[^"]+"><\/script>/);
});

test("una foto LP per ogni colore e tema, leggera", () => {
  for (const [id] of accenti(athlete)) for (const t of ["scuro", "chiaro"]) {
    const f = path.join(www, "img", "vetro", `${id}-${t}.webp`);
    assert.ok(fs.existsSync(f), f);
    assert.ok(fs.statSync(f).size < 80 * 1024, `${id}-${t} troppo pesante`);
  }
  assert.match(invito, /img\/vetro\/lippolis-scuro\.webp/);
});

test("fogli di stile nell'ordine giusto: il Natale può coprire i colori, il pannello viene per ultimo", () => {
  const ordine = (html, files) => files.map((f) => html.indexOf(`href="${f}?v=`));
  const a = ordine(athlete, ["chat.css", "vetro.css", "natale.css"]), c = ordine(coach, ["chat.css", "vetro.css", "vetro-coach.css"]);
  for (const o of [a, c]) { assert.ok(o.every((i) => i > 0)); assert.deepEqual([...o].sort((x, y) => x - y), o); }
  assert.match(css, /html:root\{[\s\S]*?--device:var\(--v-bg/);
  assert.match(read("natale.css"), /html\[data-natale\]\{[\s\S]*?--device:/);
});

test("in home ci sono tutte le settimane, sotto l'allenamento di oggi, e si aprono", () => {
  const home = athlete.slice(athlete.indexOf("  function renderWorkoutList("), athlete.indexOf("  function renderWorkoutDetail("));
  assert.match(home, /\$\{heading\}\$\{hero\}\$\{valuta\}\$\{installa\}\$\{nascita\}\$\{renderProgramWeeks\(/);
  assert.match(home, /querySelectorAll\('\[data-week\]'\)\.forEach\(b=>b\.onclick/);
  const settimane = athlete.slice(athlete.indexOf("  function renderProgramWeeks("), athlete.indexOf("  function renderProgramWeeks(") + 2600);
  assert.match(settimane, /PROGRAMMA\.settimane\.map\(/);
  assert.match(settimane, /class="settimane"/);
});

test("titoli dei giorni: grandi in home, a capo dopo la barra negli elenchi", () => {
  const esc = (s) => String(s), corpo = (nome) => athlete.match(new RegExp(`function ${nome}\\(t\\)\\{[\\s\\S]*?\\n?  ?\\}(?=\\n)`))[0];
  const { titoloGrande, titoloHTML } = new Function("esc", `${athlete.match(/function titoloGiorno\(t\)\{[^\n]*\}/)[0]}\n${corpo("titoloGrande")}\n${athlete.match(/function titoloHTML\(t\)\{[^\n]*\}/)[0]}\nreturn {titoloGrande,titoloHTML};`)(esc);
  assert.deepEqual(titoloGrande("Dorso/Bicipiti"), { html: "<span>Dorso</span> <span>Bicipiti</span>", lungo: false });
  assert.equal(titoloGrande("Petto/Spalle/Tricipiti").lungo, true);
  assert.equal(titoloHTML("PETTO/SPALLE"), "Petto/<wbr>Spalle");
});

test("pannello: la barra porta alle stesse sezioni delle card di «Oggi»", () => {
  const vai = [...coach.matchAll(/data-vai="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(vai, ["home", "clienti", "workout", "nutrizione"]);
  const mappa = coach.match(/const SEZIONE=\{([^}]+)\}/)[1];
  for (const vista of ["home", "priorita", "clienti", "cliente", "chat", "workout", "nutrizione", "esercizio", "programma", "piano", "impostazioni"]) assert.match(mappa, new RegExp(`\\b${vista}:`));
  for (const id of ["brand", "coachChat", "coachChatUnread", "coachSwitch", "coachLogout", "coachTema", "coachSettings"]) assert.equal((coach.match(new RegExp(`id="${id}"`, "g")) || []).length, 1, id);
});

test("regole grafiche anche nei fogli nuovi: pesi fino a 600, niente maiuscoletto, niente ombre colorate", () => {
  for (const [nome, foglio] of [["vetro", css], ["vetro-coach", cssPannello], ["natale", read("natale.css")]]) {
    assert.doesNotMatch(foglio, /font-weight: ?(700|800|900)\b/, nome);
    assert.doesNotMatch(foglio, /font: ?(700|800|900) /, nome);
    assert.doesNotMatch(foglio.replace(/::first-letter\{text-transform:uppercase;\}/g, ""), /text-transform: ?uppercase/, nome);
    for (const [, v] of foglio.matchAll(/box-shadow:([^;}]*rgba\(var\(--accent-rgb\)[^;}]*)/g)) assert.match(v.trim(), /^0 0 0 /, v);
  }
});

test("barra in basso trasparente, ma le scritte si leggono su qualunque cosa ci passi dietro", () => {
  const canali = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), esa = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  for (const hex of [...accenti(athlete).map((a) => a[1]), "#8FE0EC"]) for (const scuro of [true, false]) {
    const t = V.tavolozza(hex, scuro), barra = t["--barra-giu"], dove = `${hex} ${scuro ? "scuro" : "chiaro"}`;
    const [, tinta, a] = scuro ? barra.match(/(#[0-9a-f]{6})([0-9A-F]{2})$/) : [0, "#FFFFFF", barra.match(/([.\d]+)\)$/)[1]];
    const peso = scuro ? parseInt(a, 16) / 255 : Number(a), luce = Number(t["--sfoca-giu"].match(/brightness\(([.\d]+)\)/)?.[1] ?? 1);
    assert.ok(peso <= 0.5, `troppo piena ${dove}`);
    const dietro = scuro ? 255 * luce : 32; // caso peggiore: bianco sotto la barra scura, antracite sotto quella chiara
    const velo = scuro ? 0.045 : 0, fondo = esa(canali(tinta).map((c) => (c * peso + dietro * (1 - peso)) * (1 - velo) + 255 * velo));
    assert.ok(V.contrasto(t["--v-t"], fondo) >= 4.5, `scritte ${dove}: ${V.contrasto(t["--v-t"], fondo).toFixed(2)}`);
  }
  assert.match(css, /\.phone \.tabbar,\.phone \.timerbar\{[^}]*background:var\(--barra-giu\)[^}]*backdrop-filter:var\(--sfoca-giu\)/);
  assert.match(cssPannello, /\.sezioni\{position:fixed;[^}]*background:var\(--barra-giu\)/);
  assert.match(read("natale.css"), /--barra-giu:[^;]+!important/);
});

test("carichi suggeriti: di più e di meno hanno un colore proprio, diverso da ogni colore scelto", () => {
  const valore = (n) => css.match(new RegExp(`--${n}:(#[0-9A-F]{6})`))[1];
  const canali = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), distanza = (a, b) => Math.hypot(...canali(a).map((v, i) => v - canali(b)[i]));
  assert.match(css, /\.phone \.sg:is\(\.up,\.zav\)\{background:var\(--piu\); color:var\(--piu-ink\);\}/);
  assert.match(css, /\.phone \.sg\.down\{background:var\(--meno\); color:var\(--meno-ink\);\}/);
  for (const n of ["piu", "meno"]) {
    assert.ok(V.contrasto(valore(n), valore(`${n}-ink`)) >= 7, n);
    for (const [id, hex] of accenti(athlete)) assert.ok(distanza(valore(n), V.effettivo(hex, false)) > 45 && distanza(valore(n), hex) > 45, `${n} troppo simile a ${id}`);
  }
  assert.ok(distanza(valore("piu"), valore("meno")) > 150);
});

test("home: la foto sfuma da sola, senza una fascia del colore di fondo che lascia una riga scorrendo", () => {
  assert.doesNotMatch(css + read("natale.css"), /\.hero-foto[^{,]*::after/);
  assert.match(css, /\.hero-foto\{[\s\S]*?mask-image:linear-gradient\(to bottom,[^;]*transparent 98\.5%\)/);
});
