// Import di una scheda Excel (stesso formato di CoachPlus) direttamente dal pannello coach, anche da telefono.
// È la traduzione fedele di lpt_schede.py (app «LIPPOLIS PT» per PC): stessi Excel, stessa logica, stesso risultato.
//   - il NOME della scheda è il nome del file; il CLIENTE è la parte prima di « - »;
//   - Numero_Settimane = totale; la Settimana 1 è il riferimento, una settimana non scritta è sua copia;
//   - superserie: righe consecutive con lo stesso codice; «Allenamento » davanti al giorno si toglie,
//     «— Scarico» in fondo segna la settimana di scarico;
//   - un esercizio fuori dalla libreria dell'app non blocca: resta col nome dell'Excel.
// Modulo puro (niente DOM, niente rete): riceve le righe del foglio già lette.
import { NOMI_ESERCIZI, UNILATERALI_PREDEFINITI } from "./nomi-esercizi-import.mjs";

export function norm(s) {
  return String(s ?? "").trim().toLowerCase().replace(/’/g, "'").normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/\s+/).filter(Boolean).join(" ");
}

const ALIAS_COLONNE = {
  nome_programma: ["nome programma", "programma", "nome scheda", "scheda"],
  numero_settimane: ["numero settimane", "n settimane", "settimane totali", "tot settimane"],
  settimana: ["settimana", "sett", "week", "n settimana"],
  giorno_numero: ["giorno numero", "giorno", "n giorno", "day"],
  nome_workout: ["nome workout", "workout", "nome giorno", "titolo giorno"],
  nome_esercizio: ["nome esercizio", "esercizio", "exercise"],
  tipo_parametro: ["tipo parametro", "tipo", "tipo par"],
  serie: ["serie", "sets", "set"],
  rip: ["rip", "ripetizioni", "rip tempo", "ripetizioni tempo", "reps"],
  recupero: ["recupero", "rec", "riposo", "rest"],
  peso: ["peso", "carico", "weight", "kg"],
  rpe: ["rpe"], rir: ["rir"], tut: ["tut", "tempo esecuzione"],
  note: ["note", "nota", "info", "commento"],
  superserie: ["superserie", "superset", "super serie"]
};
const POSIZIONI_LEGACY = { nome_programma: 0, numero_settimane: 1, giorno_numero: 2, nome_workout: 3, nome_esercizio: 4,
  tipo_parametro: 5, serie: 6, rip: 7, recupero: 8, peso: 9, rpe: 10, rir: 11, tut: 12, note: 13, superserie: 14 };
const normCol = s => norm(String(s ?? "").replace(/[_/-]/g, " "));
const REV_ALIAS = {};
for (const [campo, alias] of Object.entries(ALIAS_COLONNE)) for (const a of alias) REV_ALIAS[normCol(a)] ??= campo;
for (const campo of Object.keys(ALIAS_COLONNE)) REV_ALIAS[normCol(campo)] = campo;

function mappaIntestazione(riga) {
  const m = {};
  (riga || []).forEach((cella, i) => { const campo = REV_ALIAS[normCol(cella)]; if (campo && !(campo in m)) m[campo] = i; });
  return "giorno_numero" in m && "nome_esercizio" in m ? m : null;
}
const val = (riga, mappa, campo) => { const i = mappa[campo]; return i !== undefined && i < riga.length ? riga[i] : null; };
const vuota = v => v === null || v === undefined || v === "";

// Testo di una cella: 10.0 → «10», come str() in Python.
export function testo(v) {
  if (vuota(v)) return "";
  if (typeof v === "number" && Number.isInteger(v)) return String(v);
  return String(v).trim();
}
function numONone(v) {
  if (vuota(v) || String(v).trim() === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? Math.trunc(n) : null;
}
const pad = n => String(n).padStart(2, "0");
// round() di Python: i ,5 vanno al pari (56,5 → 56), così il risultato è identico all'app per PC.
const arrotonda = x => { const f = Math.floor(x), d = x - f; return d > 0.5 + 1e-9 ? f + 1 : d < 0.5 - 1e-9 ? f : (f % 2 === 0 ? f : f + 1); };

// '01:30' → '01:30'; orario Excel (frazione di giorno) → 'mm:ss'; 90 → '01:30'.
export function recuperoTesto(v) {
  if (vuota(v) || testo(v) === "") return "";
  if (typeof v === "number" && v > 0 && v < 1) {
    // Excel scrive 01:30 come 1 ora e 30 minuti: per un recupero vale minuti:secondi
    const sec = Math.round(v * 86400), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    const tot = s === 0 && h ? h * 60 + m : m * 60 + s;
    return `${pad(Math.floor(tot / 60))}:${pad(tot % 60)}`;
  }
  const s = testo(v);
  if (/^\d+$/.test(s)) { const n = +s; return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
  const m = /^(\d+):(\d{1,2}):(\d{2})$/.exec(s);
  if (m) return `${pad(+m[1])}:${pad(+m[2])}`;
  return s;
}
function parseTipo(v) {
  const s = norm(v);
  return s.startsWith("temp") || s === "time" || s.startsWith("second") ? "tempo" : "ripetizioni";
}

// righe: array di righe (array di celle, valori grezzi). Ritorna {nomeProg, nSettimane, settimane:{w:{g:{nome,esercizi}}}}.
export function leggiFoglio(righe) {
  let mappa = null, primaDati = 1;
  for (let i = 0; i < Math.min(5, righe.length); i++) { const m = mappaIntestazione(righe[i]); if (m) { mappa = m; primaDati = i + 1; break; } }
  if (!mappa) { mappa = { ...POSIZIONI_LEGACY }; primaDati = 1; }
  let nomeProg = null, nSettimane = null;
  const settimane = {};
  for (const r of righe.slice(primaDati)) {
    if (!r || r.every(vuota)) continue;
    const riga = Array.from(r);
    const prog = val(riga, mappa, "nome_programma");
    if (!vuota(prog) && !nomeProg) nomeProg = String(prog).trim();
    if (nSettimane === null) { const v = numONone(val(riga, mappa, "numero_settimane")); if (v !== null) nSettimane = v; }
    const gn = val(riga, mappa, "giorno_numero");
    if (vuota(gn)) continue;
    const gf = Number(String(gn)); if (!Number.isFinite(gf)) continue;
    const g = Math.trunc(gf);
    const cellaW = val(riga, mappa, "settimana");
    let w = numONone(cellaW);
    if (w === null && !vuota(cellaW)) throw new Error(`colonna Settimana: valore non numerico «${cellaW}» (riga del giorno ${g}) — serve un numero, es. 6`);
    w = Math.max(1, w || 1);
    const giorni = settimane[w] ??= {};
    const nomeWk = val(riga, mappa, "nome_workout");
    if (!giorni[g]) giorni[g] = { nome: !vuota(nomeWk) && String(nomeWk).trim() ? String(nomeWk).trim() : `Giorno ${g}`, esercizi: [] };
    const nomeEs = val(riga, mappa, "nome_esercizio");
    if (vuota(nomeEs) || !String(nomeEs).trim()) continue;
    giorni[g].esercizi.push({
      nome: String(nomeEs).split(/\s+/).filter(Boolean).join(" "),
      tipo: parseTipo(val(riga, mappa, "tipo_parametro")),
      serie: numONone(val(riga, mappa, "serie")),
      rip: testo(val(riga, mappa, "rip")),
      rec: recuperoTesto(val(riga, mappa, "recupero")),
      carico: testo(val(riga, mappa, "peso")),
      rpe: testo(val(riga, mappa, "rpe")),
      rir: testo(val(riga, mappa, "rir")),
      tut: testo(val(riga, mappa, "tut")),
      note: testo(val(riga, mappa, "note")),
      superserie: testo(val(riga, mappa, "superserie"))
    });
  }
  return { nomeProg, nSettimane, settimane };
}

export function settimaneTotali(nSettimane, settimane) {
  let n = Number.isInteger(nSettimane) ? nSettimane : 1;
  const chiavi = Object.keys(settimane || {}).map(Number);
  if (chiavi.length) n = Math.max(n, ...chiavi);
  return Math.max(1, n);
}
export function risolviPiano(settimane, nTot) {
  const base = settimane[1];
  if (!base) throw new Error("manca la Settimana 1: è il riferimento di tutte le altre");
  const piano = {};
  for (let w = 1; w <= nTot; w++) piano[w] = { giorni: settimane[w] ?? base, fonte: settimane[w] ? w : 1 };
  return piano;
}

const SCARICO = /\s*[—–-]\s*scarico\s*$/i;
const GIORNI_SETT = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
const UNILAT_NOME = /singol|unilater|\buni\b|bulgar|alternat|monolater|un braccio|una gamba/i;
const UNILAT_REPS = /per (lato|gamba|braccio)/i;
const UNILAT_NOTA = /(prima|tra) (un|una) (braccio|gamba)\b.{0,20}\b(l'altro|l'altra|altro|altra)|(ripetizioni|reps|rip\.?|colpi) per (lato|gamba|braccio)/i;
const BILAT = /a due braccia|due braccia insieme|con entrambe le braccia|entrambe le braccia|a due gambe|con entrambe le gambe|bilaterale/i;
const TUT_OK = /^\d{1,3}(?:[-–]\d{1,3}){3}$/;

function secDaTesto(v) {
  const t = String(v ?? "").trim();
  if (!t) return null;
  let m = /^(\d+):(\d{1,2})$/.exec(t);
  if (m) return +m[1] * 60 + +m[2];
  m = /^(\d+(?:[.,]\d+)?)\s*(?:s|sec|secondi?)?$/i.exec(t);
  return m ? arrotonda(Number(m[1].replace(",", "."))) : null;
}
function recApp(v) { const s = secDaTesto(v); return s === null ? "1:30" : `${Math.floor(s / 60)}:${pad(s % 60)}`; }
function secondi(v) {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return 0;
  if (s.includes(":")) { const [a, b] = s.split(":"); return parseInt(a, 10) * 60 + parseInt(b, 10); }
  const m = /[\d.,]+/.exec(s);
  if (!m) return 0;
  const n = Number(m[0].replace(",", "."));
  return arrotonda(s.includes("min") ? n * 60 : n);
}
// «10/12» → «10-12»; «2 x 6/8 - 1 x 10/12» con 3 serie → anche serie per serie.
export function repsApp(rip, serie) {
  const t = rip.trim().replace(/(\d+)\s*\/\s*(\d+)/g, "$1-$2") || "8-10";
  if (/^\s*\d+\s*[x×]\s*\d+(?:-\d+)?(?:\s*[-–—+,;]\s*\d+\s*[x×]\s*\d+(?:-\d+)?)+\s*$/i.test(t)) {
    const perSerie = [];
    for (const [, n, r] of t.matchAll(/(\d+)\s*[x×]\s*(\d+(?:-\d+)?)/gi)) for (let k = 0; k < +n; k++) perSerie.push(r);
    if (serie && perSerie.length === serie) return [t, perSerie, null];
    return [t, null, `«${rip}»: ${perSerie.length} serie scritte ma la colonna Serie dice ${serie}`];
  }
  if (!/^\s*\d/.test(t) && !/^(amrap|cedimento|max)$/i.test(t)) return [t, null, `«${rip}»: non inizia con un numero, l'app non potrà suggerire i carichi`];
  return [t, null, null];
}
const passo = nome => { const n = nome.toLowerCase(); return n.includes("manubri") || n.includes("hammer") || n.includes("curl") ? 2 : 2.5; };
function minuti(esercizi) {
  let tot = 0;
  for (const e of esercizi) tot += e.serie * (40 + (secDaTesto(e.rec) || 0)) * (e.unilaterale ? 2 : 1);
  return Math.max(10, Math.min(600, arrotonda(tot / 60)));
}

export function mappaLibreria(libreria) {
  const m = new Map();
  for (const v of libreria || []) if (v?.nome) m.set(norm(v.nome), v);
  return m;
}

function giornoApp(k, dx, mappaLib, nomiEsercizi, fuori, avvisi, w, g, unilatPredef) {
  let titolo = dx.nome.replace(/^allenamento\s+/i, "").trim();
  const scarico = SCARICO.test(titolo);
  titolo = titolo.replace(SCARICO, "").trim() || `Giorno ${g}`;
  const righe = dx.esercizi, esercizi = [];
  let lettera = 0, i = 0;
  while (i < righe.length) {
    const gruppo = [righe[i]];
    if (righe[i].superserie) while (i + gruppo.length < righe.length && righe[i + gruppo.length].superserie === righe[i].superserie) gruppo.push(righe[i + gruppo.length]);
    const L = String.fromCharCode(65 + lettera);
    gruppo.forEach((x, j) => {
      if (!x.serie || x.serie < 1 || x.serie > 20) throw new Error(`settimana ${w}, giorno ${g}, «${x.nome}»: serie mancanti o oltre 20 (l'app ne accetta da 1 a 20)`);
      const nome = x.nome;
      const voce = mappaLib.get(norm(nomiEsercizi[nome] ?? nome)) || mappaLib.get(norm(nome)) || null;
      if (!voce && !fuori.includes(nome)) fuori.push(nome);
      const ex = { badge: gruppo.length > 1 ? L + (j + 1) : L, nome, muscolo: voce?.muscolo || "" };
      for (const campo of ["video", "videoStoragePath"]) if (voce?.[campo]) ex[campo] = voce[campo];
      if (x.tipo === "tempo") {
        const sec = secondi(x.rip);
        if (sec <= 0) throw new Error(`settimana ${w}, giorno ${g}, «${x.nome}»: durata «${x.rip}» non valida (es. 10:00)`);
        Object.assign(ex, { serie: x.serie, reps: String(sec), unita: "sec" });
      } else {
        const [reps, perSerie, avv] = repsApp(x.rip, x.serie);
        if (avv && !avvisi.includes(avv)) avvisi.push(avv);
        Object.assign(ex, { serie: x.serie, reps });
        if (perSerie) ex.repsSerie = perSerie;
      }
      Object.assign(ex, { rir: /^\d+$/.test(x.rir) ? +x.rir : /^\d+$/.test(x.rpe) ? 10 - +x.rpe : 2,
        rec: recApp(x.rec), carico: x.carico, step: passo(nome), note: x.note.slice(0, 2000) });
      if (TUT_OK.test(x.tut)) ex.tempo = x.tut;
      if (voce?.video) ex.video_ref = voce.video;
      if (voce?.videoStoragePath) ex.videoStoragePath = voce.videoStoragePath;
      if (gruppo.length > 1) ex.ss = x.superserie;
      ex.unilaterale = !!(UNILAT_NOME.test(nome) || UNILAT_REPS.test(ex.reps) || UNILAT_NOTA.test(ex.note) || unilatPredef.has(norm(nome)))
        && !(BILAT.test(ex.reps) || BILAT.test(ex.note));
      esercizi.push(ex);
    });
    if (righe[i].superserie && gruppo.length === 1) avvisi.push(`superserie «${righe[i].superserie}» con un solo esercizio (${righe[i].nome})`);
    lettera++;
    i += gruppo.length;
  }
  if (esercizi.length < 1 || esercizi.length > 40) throw new Error(`settimana ${w}, giorno ${g}: da 1 a 40 esercizi per giorno`);
  return [{ dn: GIORNI_SETT[k % 7], dt: String.fromCharCode(65 + k), titolo, min: minuti(esercizi), esercizi }, scarico];
}

const isoPiu = (iso, giorni) => new Date(Date.parse(iso + "T12:00:00Z") + giorni * 86400000).toISOString().slice(0, 10);

export function programmaApp(nome, dal, piano, nTot, mappaLib, nomiEsercizi = NOMI_ESERCIZI, unilatPredef = UNILATERALI_PREDEFINITI) {
  const fuori = [], avvisi = [], settimane = [];
  const predef = new Set([...unilatPredef].map(norm));
  for (let w = 1; w <= nTot; w++) {
    const giorniXl = piano[w].giorni, chiavi = Object.keys(giorniXl).map(Number).sort((a, b) => a - b);
    if (chiavi.length < 1 || chiavi.length > 7) throw new Error(`settimana ${w}: da 1 a 7 giorni`);
    const giorni = []; let scarico = false;
    chiavi.forEach((g, k) => { const [gg, sc] = giornoApp(k, giorniXl[g], mappaLib, nomiEsercizi, fuori, avvisi, w, g, predef); giorni.push(gg); scarico ||= sc; });
    const inizio = isoPiu(dal, 7 * (w - 1));
    settimane.push({ n: w, dal: inizio, al: isoPiu(inizio, 6), fase: scarico ? "Scarico" : "", giorni });
  }
  return [{ nome, dal: settimane[0].dal, al: settimane.at(-1).al, settimane }, fuori, avvisi];
}

// 'Marika Cardano - 9° livello.xlsx' → 'Marika Cardano'
// Nome della scheda dal file; il telefono a volte aggiunge « (1)» ai download doppi: si toglie.
export function nomeScheda(file) { return String(file).replace(/\.[^.]+$/, "").replace(/\s*\(\d+\)$/, "").trim(); }
export function nomeDalFile(file) {
  const base = nomeScheda(file);
  const m = /^consigli alimentari\s*-\s*(.+?)\s*\d*$/i.exec(base);
  return m ? m[1].trim() : base.split(" - ")[0].trim();
}
export function trovaCliente(nome, clienti) {
  const n = norm(nome);
  const trovati = clienti.filter(c => [norm(`${c.first_name} ${c.last_name}`), norm(`${c.last_name} ${c.first_name}`), norm(c.display_name)].includes(n));
  if (trovati.length === 1) return [trovati[0], null];
  if (trovati.length > 1) return [null, `più clienti si chiamano «${nome}»`];
  const simili = clienti.filter(c => (norm(c.last_name) && n.includes(norm(c.last_name))) || (norm(c.first_name) && n.includes(norm(c.first_name)))).map(c => `${c.first_name} ${c.last_name}`);
  return [null, `«${nome}» non è tra i clienti dell'app${simili.length ? ` (forse: ${simili.slice(0, 3).join(", ")})` : ""}`];
}
export function prossimoLunedi(oggi = new Date()) {
  const d = new Date(Date.UTC(oggi.getFullYear(), oggi.getMonth(), oggi.getDate(), 12));
  const giorno = (d.getUTCDay() + 6) % 7; // lunedì = 0
  return new Date(d.getTime() + ((7 - giorno) % 7) * 86400000).toISOString().slice(0, 10);
}
export function elencoNumeri(numeri) {
  if (!numeri.length) return "";
  const blocchi = []; let inizio = numeri[0], prec = numeri[0];
  for (const n of numeri.slice(1)) { if (n === prec + 1) { prec = n; continue; } blocchi.push(inizio === prec ? `${inizio}` : `${inizio}-${prec}`); inizio = prec = n; }
  blocchi.push(inizio === prec ? `${inizio}` : `${inizio}-${prec}`);
  return blocchi.join(", ");
}

// Tutto il percorso di un file: righe del foglio → scheda pronta + cliente + avvisi.
export function preparaScheda({ nomeFile, righe, clienti = [], libreria = [], inizio, nomiEsercizi = NOMI_ESERCIZI }) {
  const nome = nomeScheda(nomeFile);
  const res = { file: nomeFile, nome, cliente: null, stato: null, errore: null, fuori: [], avvisi: [], programma: null, numSettimane: 0, varianti: [], settimaneVuote: false };
  try {
    const { nSettimane, settimane } = leggiFoglio(righe);
    if (!Object.keys(settimane).length) return { ...res, stato: "errore", errore: "nessun giorno/esercizio trovato nel file" };
    res.numSettimane = settimaneTotali(nSettimane, settimane);
    res.settimaneVuote = nSettimane === null;
    const piano = risolviPiano(settimane, res.numSettimane);
    res.varianti = Object.entries(piano).filter(([, c]) => c.fonte !== 1).map(([w]) => +w).sort((a, b) => a - b);
    [res.programma, res.fuori, res.avvisi] = programmaApp(nome, inizio, piano, res.numSettimane, mappaLibreria(libreria), nomiEsercizi);
  } catch (error) {
    return { ...res, stato: "errore", errore: error.message };
  }
  const [cliente, motivo] = trovaCliente(nomeDalFile(nomeFile), clienti);
  if (!cliente) {
    if (motivo?.includes("più clienti")) return { ...res, stato: "da_correggere", errore: motivo };
    return { ...res, stato: "libreria", nota: "nessun cliente con questo nome: va solo in Workout" };
  }
  res.cliente = cliente;
  if (cliente.status !== "active") return { ...res, stato: "libreria", nota: `${cliente.first_name} ${cliente.last_name} è sospeso/a: la scheda va solo in Workout` };
  return { ...res, stato: "pronto" };
}
