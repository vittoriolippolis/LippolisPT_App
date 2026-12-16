// Pannello coach da telefono: conferme dentro il pannello (confirm() è bloccato nei browser delle app)
// e avvio più veloce (libreria del database inclusa nel sito, lettore Excel solo quando serve, cache con 304).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const coach = fs.readFileSync(path.join(root, "www", "src", "coach-mockup.mjs"), "utf8");
const html = fs.readFileSync(path.join(root, "www", "coach.html"), "utf8");

test("nessun confirm() del browser nel pannello: Elimina funziona anche dentro WhatsApp o altre app", () => {
  assert.doesNotMatch(coach.replace(/\/\/[^\n]*/g, ""), /\bconfirm\(/);
  assert.match(coach, /if\(!await conferma\(what,\{titolo:r\.published\?"Elimina scheda":"Elimina dallo storico",ok:"Elimina",pericolo:true\}\)\)return;/);
  assert.match(html, /window\.CoachDB\.conferma\(testo,\{titolo:'Elimina settimana'/);
});

test("avvio: supabase dal sito, lettore Excel solo quando serve, workspace e clienti in parallelo", () => {
  const sb = fs.readFileSync(path.join(root, "www", "src", "supabase.mjs"), "utf8");
  assert.match(sb, /import \{ createClient \} from "\.\.\/vendor\/supabase-js-2\.120\.1\.mjs";/);
  assert.ok(fs.statSync(path.join(root, "www", "vendor", "supabase-js-2.120.1.mjs")).size > 100000);
  assert.doesNotMatch(html, /<script src="https:\/\/cdn\.sheetjs\.com/);
  assert.match(html, /window\.caricaXLSX=/);
  assert.match(coach, /const directory=fetchDirectory\(\); directory\.catch\(\(\)=>\{\}\);/);
  assert.match(coach, /await loadDirectory\(directory\);/);
});

test("cache: file del sito ricontrollati (304) invece di riscaricati, librerie tenute 30 giorni", () => {
  const fb = JSON.parse(fs.readFileSync(path.join(root, "firebase.json"), "utf8"));
  const h = fb.hosting.headers;
  for (const src of ["**/*.html", "**/*.mjs", "**/*.js"]) assert.equal(h.find(x => x.source === src).headers[0].value, "no-cache");
  assert.equal(h.at(-1).source, "/vendor/**");
  assert.match(h.at(-1).headers[0].value, /max-age=2592000/);
});

test("salvataggi con tempo massimo e pulsante che mostra «Attendere…» (Elimina in Workout dal telefono)", () => {
  assert.match(coach, /function conLimite\(builder,ms=window\.__limiteMs\|\|25000\)\{/);
  assert.equal((coach.match(/conLimite\(supabase\.rpc\("save_coach_workspace"/g) || []).length, 2);
  assert.match(coach, /checked\(await conLimite\(supabase\.from\("coach_workspaces"\)/);
  assert.match(coach, /await entroTempo\(adminCall\("archiveProgramDraft"/);
  assert.match(coach, /submit\.textContent="Attendere…";/);
  assert.match(coach, /finally\{submit\.disabled=false; submit\.textContent=testo;\}/);
});

test("Elimina in Workout: richiesta per la sola scheda e limite anche se si blocca il rinnovo dell'accesso", () => {
  const sql = fs.readFileSync(path.join(root, "supabase", "migrations", "202612160001_elimina_dalla_libreria.sql"), "utf8");
  assert.match(sql, /private\.is_active_coach\(v_actor\)/);
  assert.match(sql, /revoke all on function public\.coach_delete_library_item\(text, text\) from public, anon, authenticated;/);
  assert.match(coach, /return entroTempo\(Promise\.resolve\(builder\.abortSignal\(ctrl\.signal\)\),ms\)/);
  assert.match(coach, /conLimite\(supabase\.rpc\("coach_delete_library_item"/);
  assert.match(coach, /await deleteLibraryItem\("programs",ui\.programmi,p\);/);
  assert.match(coach, /await deleteLibraryItem\("mealPlans",ui\.pianiAlimentari,p\);/);
  const sb = fs.readFileSync(path.join(root, "www", "src", "supabase.mjs"), "utf8");
  assert.match(sb, /global: \{ fetch: fetchConLimite \}/);
});
