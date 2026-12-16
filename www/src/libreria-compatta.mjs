// Formato compatto delle programmazioni nella libreria Workout (coach_workspaces.content.programs).
// Una scheda nel formato del pannello ripete gli stessi dati per ogni serie di ogni settimana: pesava circa 300 KB
// e bastavano una decina di schede per superare i 3 MB ammessi dal database (nessun salvataggio riusciva più).
// Qui ogni pezzo ripetuto si scrive una volta sola in «pool» e altrove c'è il suo numero: {"$":n}. Non si perde niente.
// Nome, id, clienti e aggiornato restano in chiaro: li legge anche l'app del PC.
const MINIMO = 24;

const tutteLeSerie = weeks => (weeks || []).flatMap(w => (w?.giorni || []).flatMap(g => (g?.esercizi || []).flatMap(e => e?._advanced?.sets || [])));

export function compatta(p) {
  if (!Array.isArray(p?.weeks) || JSON.stringify(p.weeks).includes('"$":')) return p;
  const { weeks, ...resto } = p, pool = [], posto = new Map();
  // gli id delle serie sono casuali: servono solo se una serie ne richiama un'altra, altrimenti si rifanno alla lettura
  const conId = tutteLeSerie(weeks).some(s => s?.parent_set_id);
  const serie = new Set(conId ? [] : tutteLeSerie(weeks));
  const metti = v => {
    const chiave = JSON.stringify(v);
    if (chiave === undefined || chiave.length < MINIMO) return v;
    if (!posto.has(chiave)) { posto.set(chiave, pool.length); pool.push(v); }
    return { $: posto.get(chiave) };
  };
  const scrivi = v => {
    if (Array.isArray(v)) return metti(v.map(x => scrivi(x === undefined ? null : x)));
    if (v && typeof v === "object") {
      const o = {};
      for (const [k, x] of Object.entries(v)) if (x !== undefined && !(k === "id" && serie.has(v))) o[k] = scrivi(x);
      return metti(o);
    }
    return typeof v === "string" ? metti(v) : v;
  };
  const scritte = scrivi(weeks);
  return { ...resto, formato: "compatto", pool, weeks: scritte };
}

export function espandi(p) {
  if (p?.formato !== "compatto") return p;
  const { formato, pool, weeks, ...resto } = p;
  // ogni richiamo diventa una copia nuova: il pannello modifica gli oggetti sul posto
  const leggi = v => {
    if (Array.isArray(v)) return v.map(leggi);
    if (v && typeof v === "object") {
      if (typeof v.$ === "number") return leggi(pool[v.$]);
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, leggi(x)]));
    }
    return v;
  };
  const lette = leggi(weeks);
  for (const s of tutteLeSerie(lette)) if (s && !s.id) s.id = crypto.randomUUID();
  return { ...resto, weeks: lette };
}
