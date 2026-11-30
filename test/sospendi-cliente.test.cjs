const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.resolve(__dirname, "..", f), "utf8");

test("sospendi/riattiva: il parametro non sovrascrive il nome dell'azione", () => {
  const ui = read("www/src/coach-mockup.mjs");
  const call = ui.match(/adminCall\("setClientAccess",\{([^}]*)\}\)/)[1];
  assert.doesNotMatch(call, /(^|,)action:/, "un campo 'action' nel payload sovrascrive setClientAccess");
  assert.match(call, /accessAction:/);
  const api = read("supabase/functions/admin-api/index.ts");
  assert.match(api, /String\(body\.accessAction \|\| ""\)/);
  // nessuna chiamata adminCall deve passare un campo action nel payload
  for (const m of ui.matchAll(/adminCall\("[^"]+",\{([^}]*)\}/g)) assert.doesNotMatch(m[1], /(^|,)\s*action:/);
});
