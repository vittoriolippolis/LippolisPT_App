// File .md per il coach da scaricare anche dal telefono: questionari, storico pesi di una scheda e
// «pacchetto cambio scheda» (valutazione + anamnesi + storico + pesate) con tutto quello che serve per la scheda nuova.
import { QUESTIONARI, testoRisposta, daNotare } from "./questionari.mjs";
import "../nomi-esercizi.js";

const num = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });
const dataLunga = v => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(new Date(v));
const dataBreve = v => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" }).format(new Date(v));
const giorno = v => new Date(v).toISOString().slice(0, 10);
const chiave = n => globalThis.chiaveNomeEsercizio ? globalThis.chiaveNomeEsercizio(n) : String(n || "").toLocaleLowerCase("it");
const h = (livello, testo) => "#".repeat(Math.min(6, livello)) + " " + testo;

// Nome del file: solo lettere, cifre, spazi e . _ - (il resto si perde su alcuni telefoni).
export function nomeFile(...parti) {
  const base = parti.filter(Boolean).join(" - ").replace(/°/g, "").normalize("NFC")
    .replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  return (base || "lippolis") + ".md";
}

function titoloQuestionario(q) {
  return q.kind === "anamnesi" ? "Anamnesi" : `Valutazione${q.meta?.scheda ? " · " + q.meta.scheda : ""}`;
}

// Un questionario compilato (anamnesi o valutazione di fine scheda).
export function questionarioMd(q, cliente, livello = 1) {
  const def = QUESTIONARI[q.kind];
  if (!def) return "";
  const righe = [h(livello, `${titoloQuestionario(q)} · ${cliente}`), "", `Cliente: **${cliente}**`, "", `Compilato il ${dataLunga(q.created_at)}` +
    (q.kind === "valutazione" && q.meta?.sedutePreviste ? ` · ${q.meta.sedute}/${q.meta.sedutePreviste} sedute fatte` : "")];
  const domande = def.sezioni.flatMap(s => s.domande);
  const attenzione = domande.filter(d => daNotare(d, q.answers));
  if (attenzione.length) {
    righe.push("", h(livello + 1, "Da notare"));
    attenzione.forEach(d => righe.push(`- ⚠️ ${d.testo} **${testoRisposta(d, q.answers)}**`));
  }
  for (const sez of def.sezioni) {
    righe.push("", h(livello + 1, sez.titolo));
    for (const d of sez.domande) righe.push(`- ${daNotare(d, q.answers) ? "⚠️ " : ""}${d.testo} **${testoRisposta(d, q.answers)}**`);
  }
  return righe.join("\n");
}

const kgTxt = (s, perLato) => s.kgText ? s.kgText : s.kg === null ? "—" : s.kg === 0 ? "C.L." : num.format(s.kg) + (perLato ? "/lato" : "");
const repsTxt = (s, unita) => s.repsText ? s.repsText : s.reps === null ? "—" : num.format(s.reps) + (unita === "sec" ? "s" : "");
function serieTxt(sets, unita) {
  return sets.map(s => {
    const lato = /\b(DX|SX)\b/.exec(s.series || "")?.[1];
    return `${lato ? lato + " " : ""}${kgTxt(s)}×${repsTxt(s, unita)}${s.rir === null || s.rir === undefined ? "" : ` @${num.format(s.rir)}`}`;
  }).join(" · ");
}
const migliore = sets => sets.filter(s => s.kg !== null).sort((a, b) => b.kg - a.kg || (b.reps ?? 0) - (a.reps ?? 0))[0];

// Prescrizione di ogni esercizio nella scheda (prima settimana in cui compare, e se cambia, le varianti).
function prescrizioni(programma) {
  const mappa = new Map();
  for (const w of programma?.settimane || []) for (const g of w.giorni || []) for (const e of g.esercizi || []) {
    const k = chiave(e.nome), reps = Array.isArray(e.repsSerie) && e.repsSerie.length ? e.repsSerie.join(" / ") : (e.reps ?? "");
    const t = `${e.serie} × ${reps}${e.unita === "sec" ? " s" : ""}${e.rir !== undefined && e.rir !== null && e.rir !== "" ? ` · RIR ${e.rir}` : ""}${e.rec ? ` · rec ${e.rec}` : ""}`;
    if (!mappa.has(k)) mappa.set(k, []);
    const lista = mappa.get(k);
    if (!lista.some(x => x.t === t)) lista.push({ t, sett: w.n, scarico: /scarico/i.test(String(w.fase || "")) });
  }
  return mappa;
}

// Storico pesi di una scheda: progressione esercizio per esercizio, pesate del periodo, note del cliente.
// sedute: athleteSessions(...) già filtrate sulla scheda · pesate: [{ts,v}] · programma: formato app (settimane)
export function storicoSchedaMd({ cliente, scheda, sedute, pesate = [], programma = null, livello = 1 }) {
  const ordinate = sedute.slice().sort((a, b) => a.ts - b.ts);
  const righe = [h(livello, `Storico pesi · ${scheda.name} · ${cliente}`), "", `Cliente: **${cliente}**`, "",
    `Dal ${scheda.start ? dataLunga(scheda.start) : "—"} al ${scheda.end ? dataLunga(scheda.end) : "—"} · ${scheda.ongoing ? "in corso" : "conclusa"}` +
    ` · ${ordinate.length} ${ordinate.length === 1 ? "seduta" : "sedute"}${scheda.expected ? ` su ${scheda.expected}` : ""}${scheda.skipped ? ` · ${scheda.skipped} saltate` : ""}`,
    "", "Formato serie: carico×ripetizioni @RIR (DX/SX per lato, C.L. = corpo libero)."];
  const nelPeriodo = pesate.filter(p => (!scheda.start || giorno(p.ts) >= scheda.start) && (!scheda.end || giorno(p.ts) <= scheda.end))
    .slice().sort((a, b) => a.ts - b.ts);
  if (nelPeriodo.length) {
    const a = nelPeriodo[0], b = nelPeriodo.at(-1), d = b.v - a.v;
    righe.push("", h(livello + 1, "Peso corporeo nel periodo"),
      `${num.format(a.v)} kg (${dataBreve(a.ts)}) → ${num.format(b.v)} kg (${dataBreve(b.ts)}) · ${d > 0 ? "+" : ""}${num.format(d)} kg · ${nelPeriodo.length} pesate`);
  }
  // esercizi nell'ordine in cui compaiono, nomi equivalenti uniti
  const esercizi = new Map();
  for (const s of ordinate) for (const e of s.exercises) {
    const k = chiave(e.name);
    if (!esercizi.has(k)) esercizi.set(k, { nome: e.name, unita: e.unit, righe: [], note: [] });
    const x = esercizi.get(k); x.nome = e.name;
    x.righe.push({ ts: s.ts, giorno: s.title, sett: s.week, sets: e.sets });
    if (e.note) x.note.push(`${dataBreve(s.ts)}: ${e.note}`);
  }
  const presc = prescrizioni(programma);
  righe.push("", h(livello + 1, "Progressione per esercizio"));
  if (!esercizi.size) righe.push("", "Nessuna seduta registrata con questa scheda.");
  for (const [k, x] of esercizi) {
    righe.push("", h(livello + 2, x.nome));
    const p = presc.get(k);
    if (p?.length) righe.push(`Scheda: ${p.map(v => v.t + (p.length > 1 ? ` (dalla sett. ${v.sett}${v.scarico ? ", scarico" : ""})` : "")).join(" · ")}`);
    const prima = migliore(x.righe[0].sets), ultima = migliore(x.righe.at(-1).sets);
    if (prima && ultima && x.righe.length > 1)
      righe.push(`Serie migliore: ${kgTxt(prima)}×${repsTxt(prima, x.unita)} (${dataBreve(x.righe[0].ts)}) → ${kgTxt(ultima)}×${repsTxt(ultima, x.unita)} (${dataBreve(x.righe.at(-1).ts)})`);
    righe.push("", "| Data | Sett. | Giorno | Serie |", "|---|---|---|---|");
    for (const r of x.righe) righe.push(`| ${dataBreve(r.ts)} | ${r.sett ?? "—"} | ${String(r.giorno || "").replace(/\|/g, "/")} | ${serieTxt(r.sets, x.unita)} |`);
    if (x.note.length) righe.push("", "Note del cliente: " + x.note.join(" · "));
  }
  const noteSedute = ordinate.filter(s => s.note);
  if (noteSedute.length) {
    righe.push("", h(livello + 1, "Note delle sedute"));
    noteSedute.forEach(s => righe.push(`- ${dataBreve(s.ts)} · ${s.title}: ${s.note}`));
  }
  return righe.join("\n");
}

// Tutto per scrivere la scheda nuova in un solo file.
export function pacchettoCambioSchedaMd({ cliente, scheda, sedute, pesate = [], programma = null, questionari = [] }) {
  const stessa = q => q.kind === "valutazione" && String(q.meta?.scheda || "").trim().toLocaleLowerCase("it") === String(scheda.name || "").trim().toLocaleLowerCase("it");
  const valutazione = questionari.filter(stessa).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
    || questionari.filter(q => q.kind === "valutazione").sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  const anamnesi = questionari.filter(q => q.kind === "anamnesi").sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  const ultimaPesata = pesate.slice().sort((a, b) => b.ts - a.ts)[0];
  const parti = [h(1, `Cambio scheda · ${cliente}`), "", `Cliente: **${cliente}**`, "",
    `Scheda appena conclusa: **${scheda.name}** · preparato il ${dataLunga(Date.now())}` + (ultimaPesata ? ` · ultima pesata ${num.format(ultimaPesata.v)} kg (${dataBreve(ultimaPesata.ts)})` : ""),
    "", "Contenuto: valutazione della scheda · storico pesi · anamnesi."];
  parti.push("", valutazione ? questionarioMd(valutazione, cliente, 2) + (stessa(valutazione) ? "" : "\n\n_La valutazione è di un'altra scheda: il cliente non ha ancora compilato quella di questa._")
    : h(2, "Valutazione della scheda") + "\n\nNon ancora compilata dal cliente.");
  parti.push("", storicoSchedaMd({ cliente, scheda, sedute, pesate, programma, livello: 2 }));
  parti.push("", anamnesi ? questionarioMd(anamnesi, cliente, 2) : h(2, "Anamnesi") + "\n\nNon compilata.");
  return parti.join("\n") + "\n";
}
