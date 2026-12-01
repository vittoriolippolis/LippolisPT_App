const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("questionari: domande valide, id unici, niente obiettivi decisi dal cliente oltre al suo", async () => {
  const Q = await import("../www/src/questionari.mjs");
  for (const def of [Q.ANAMNESI, Q.VALUTAZIONE]) {
    const ids = Q.domande(def).map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length, def.kind + ": id duplicati");
    for (const d of Q.domande(def)) {
      assert.ok(["numero", "scelta", "multi", "scala", "si_no", "testo", "consenso"].includes(d.tipo), d.id);
      if (["scelta", "multi"].includes(d.tipo)) assert.ok(d.opzioni.length >= 2, d.id);
    }
  }
  assert.ok(Q.domande(Q.ANAMNESI).some((d) => d.tipo === "consenso"), "serve il consenso sui dati di salute");
  assert.ok(!Q.domande(Q.ANAMNESI).some((d) => /non sai eseguire|non riesci/i.test(d.testo)));
});

test("questionari: validazione, dettaglio solo quando serve, risposte leggibili", async () => {
  const Q = await import("../www/src/questionari.mjs");
  const d = Q.domande(Q.ANAMNESI);
  const farmaci = d.find((x) => x.id === "farmaci"), peso = d.find((x) => x.id === "peso");
  assert.equal(Q.erroreDomanda(farmaci, {}), "Rispondi a questa domanda.");
  assert.equal(Q.erroreDomanda(farmaci, { farmaci: "si" }), "Specifica la risposta.");
  assert.equal(Q.erroreDomanda(farmaci, { farmaci: "si", farmaci_dettaglio: "Eutirox" }), "");
  assert.equal(Q.erroreDomanda(peso, { peso: "82,5" }), "");
  assert.match(Q.erroreDomanda(peso, { peso: "800" }), /tra 30 e 300/);
  const pulite = Q.pulisciRisposte(Q.ANAMNESI, { peso: "82,5", farmaci: "no", farmaci_dettaglio: "vecchio", extra: "x" });
  assert.deepEqual(pulite, { peso: 82.5, farmaci: "no" });
  assert.equal(Q.testoRisposta(farmaci, { farmaci: "si", farmaci_dettaglio: "Eutirox" }), "Sì · Eutirox");
  assert.equal(Q.daNotare(farmaci, { farmaci: "si" }), true);
  const val = Q.domande(Q.VALUTAZIONE).find((x) => x.id === "durata_ok");
  assert.equal(Q.erroreDomanda(val, { durata_ok: "si" }), "");
  assert.equal(Q.erroreDomanda(val, { durata_ok: "no" }), "Specifica la risposta.");
});

test("questionari: migration e collegamenti", () => {
  const sql = fs.readFileSync(path.resolve(__dirname, "../supabase/migrations/202612010001_questionari_anamnesi_valutazione.sql"), "utf8");
  assert.match(sql, /unique \(athlete_id, kind, program_key\)/);
  assert.match(sql, /private\.is_active_athlete\(v_actor\)/);
  assert.match(sql, /anamnesi_richiesta\)\s*\n\s*values\(.*,true\)/);
  const mjs = fs.readFileSync(path.resolve(__dirname, "../www/src/athlete.mjs"), "utf8");
  assert.match(mjs, /athlete_questionnaire_status/);
  assert.match(mjs, /obbligatorio: kind === "anamnesi"/);
  const html = fs.readFileSync(path.resolve(__dirname, "../www/athlete.html"), "utf8");
  assert.match(html, /if\(valutazioneDaFare\(\)\) apriValutazione\(\)/);
});
