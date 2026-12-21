// Unione delle modifiche fatte da due dispositivi (PC e telefono) sulla stessa libreria del pannello.
// Confronto a tre: base = ultima versione comune, mio = questo dispositivo, suo = quello che c'è nel database.
// Chi ha cambiato una voce vince su chi non l'ha toccata, campo per campo; nessuno cancella il lavoro dell'altro.
// Modulo puro: niente DOM e niente rete.

const oggetto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const ordinato = (v) => Array.isArray(v) ? v.map(ordinato) : oggetto(v) ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, ordinato(v[k])])) : v;
export const uguali = (a, b) => a === b || JSON.stringify(ordinato(a)) === JSON.stringify(ordinato(b));
const conId = (list) => list.every((x) => oggetto(x) && x.id != null && x.id !== "");

/** Unisce tre versioni di un valore. Se tutti e due hanno cambiato lo stesso punto resta «mio» e si chiama conflitto(). */
export function unisci(base, mio, suo, conflitto = () => {}) {
  if (uguali(mio, suo) || uguali(base, suo)) return mio;
  if (uguali(base, mio)) return suo;
  if (oggetto(mio) && oggetto(suo)) {
    const b = oggetto(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(mio), ...Object.keys(suo)])) {
      const v = unisci(b[k], mio[k], suo[k], conflitto);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(mio) && Array.isArray(suo)) {
    const b = Array.isArray(base) ? base : [];
    if (mio.length + suo.length > 0 && conId(mio) && conId(suo) && conId(b)) return unisciElenco(b, mio, suo, { conflitto });
    // Settimane, giorni ed esercizi non hanno un id: si confrontano per posizione solo se nessuno ne ha aggiunti o tolti.
    if (b.length === mio.length && b.length === suo.length) return mio.map((x, i) => unisci(b[i], x, suo[i], conflitto));
  }
  conflitto();
  return mio;
}

/** Elenchi di voci con id: aggiunte, modifiche ed eliminazioni di tutti e due. copia(voce) crea la copia in caso di conflitto. */
export function unisciElenco(base, mio, suo, { conflitto = () => {}, copia = null, eliminati = new Set() } = {}) {
  const B = new Map(base.map((x) => [x.id, x])), M = new Map(mio.map((x) => [x.id, x])), S = new Map(suo.map((x) => [x.id, x])), out = [];
  for (const x of mio) {
    const b = B.get(x.id), s = S.get(x.id);
    if (!s) { if (!b || !uguali(b, x)) out.push(x); continue; }          // tolta altrove: sparisce solo se qui non è cambiata
    let scontro = false;
    out.push(unisci(b, x, s, () => { scontro = true; conflitto(); }));
    if (scontro && copia) out.push(copia(s));
  }
  for (const x of suo) {
    if (M.has(x.id) || eliminati.has(x.id)) continue;
    const b = B.get(x.id);
    if (!b || !uguali(b, x)) out.push(x);                                 // nuova, oppure tolta qui ma modificata altrove
  }
  return out;
}

/** Copia «nuovo» dentro «vecchio» tenendo gli stessi oggetti: le schermate aperte continuano a lavorare su quelli giusti. */
export function aggiornaSulPosto(vecchio, nuovo) {
  if (vecchio === nuovo || uguali(vecchio, nuovo)) return vecchio;
  if (Array.isArray(vecchio) && Array.isArray(nuovo)) {
    const perId = vecchio.length && conId(vecchio) ? new Map(vecchio.map((x) => [x.id, x])) : null;
    const lista = nuovo.map((x, i) => { const prima = perId ? perId.get(x?.id) : vecchio[i]; return prima && typeof prima === "object" ? aggiornaSulPosto(prima, x) : x; });
    vecchio.splice(0, vecchio.length, ...lista);
    return vecchio;
  }
  if (oggetto(vecchio) && oggetto(nuovo)) {
    for (const k of Object.keys(vecchio)) if (!(k in nuovo)) delete vecchio[k];
    for (const k of Object.keys(nuovo)) vecchio[k] = vecchio[k] && typeof vecchio[k] === "object" ? aggiornaSulPosto(vecchio[k], nuovo[k]) : nuovo[k];
    return vecchio;
  }
  return nuovo;
}

/** Scheda come si confronta: senza gli id casuali delle serie, che nel database non ci sono. */
export function perConfronto(voce) {
  const p = JSON.parse(JSON.stringify(voce));
  for (const w of p.weeks || []) for (const g of w?.giorni || []) for (const e of g?.esercizi || []) {
    const sets = e?._advanced?.sets;
    if (Array.isArray(sets) && !sets.some((s) => s?.parent_set_id)) for (const s of sets) if (s) delete s.id;
  }
  delete p.viewMode; delete p.settimane; delete p.esercizi; delete p.aggiornato;
  return p;
}
