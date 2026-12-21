// Segnalazioni al PT: «inviata» solo se è arrivata; senza rete restano in coda e ripartono da sole, senza doppioni.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "..", "www", "athlete.html"), "utf8");
const a = html.indexOf("  let _codaMem=null"), b = html.indexOf("  function pushToCoach(");

function app() {
  const dati = new Map(), chiamate = [], rete = { ok: true };
  const ctx = { ACCOUNT_UID: "u1", setTimeout, setInterval() {}, document: { hidden: false, addEventListener() {} },
    localStorage: { getItem: (k) => dati.get(k) ?? null, setItem: (k, v) => dati.set(k, v), removeItem: (k) => dati.delete(k) },
    window: { addEventListener() {}, lippolisCloudSync: { sendMessage: async (m, ch, o) => { chiamate.push([m.id, ch, o.ripetuto]); return rete.ok; } } } };
  vm.createContext(ctx); vm.runInContext(html.slice(a, b) + "\nthis.invia=inviaAlCoach; this.svuota=svuotaCoda; this.coda=leggiCoda;", ctx);
  return { ctx, chiamate, rete };
}

test("anche dopo un controllo a coda vuota, gli invii successivi partono", async () => {
  const { ctx, chiamate } = app();
  await ctx.svuota();
  assert.equal(await ctx.invia({ id: "a" }, "thread"), true);
  assert.deepEqual(chiamate, [["a", "thread", false]]);
  assert.equal(ctx.coda().length, 0);
});

test("senza rete resta in coda; al ritorno parte una volta sola, controllando i doppioni", async () => {
  const { ctx, chiamate, rete } = app(); rete.ok = false;
  assert.equal(await ctx.invia({ id: "a" }, "thread"), false);
  assert.equal(ctx.coda().length, 1);
  rete.ok = true; await Promise.all([ctx.svuota(), ctx.svuota()]);
  assert.equal(ctx.coda().length, 0);
  assert.deepEqual(chiamate, [["a", "thread", false], ["a", "thread", true]]);
});
