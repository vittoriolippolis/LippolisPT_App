// Domande dei questionari strutturati: anamnesi (nuovi clienti) e valutazione della scheda terminata.
// Usato dall'app del cliente (compilazione) e dal pannello coach (lettura). Modulo puro, senza DOM.
//
// Tipi: numero {min,max,step,unita} · scelta {opzioni} · multi {opzioni} · scala {min,max,etichette}
//       si_no {dettaglio:{se:'si'|'no', domanda}} · testo · consenso
// Ogni domanda è obbligatoria salvo facoltativa:true. Per cambiare le domande, aumentare VERSIONE.

export const VERSIONE = 2; // 2: età nell'anamnesi (15/12/2026)

const SI_NO_QUALE = (domanda) => ({ se: "si", domanda });

export const ANAMNESI = Object.freeze({
  kind: "anamnesi",
  titolo: "Anamnesi",
  intro: "Prima di preparare la tua scheda ho bisogno di conoscerti. Ci vogliono circa 5 minuti: le risposte le legge solo il tuo coach.",
  sezioni: [
    { titolo: "Dati fisici", domande: [
      { id: "eta", testo: "Quanti anni hai?", tipo: "numero", min: 12, max: 99, step: 1, unita: "anni" },
      { id: "altezza", testo: "Quanto sei alto?", tipo: "numero", min: 120, max: 230, step: 1, unita: "cm" },
      { id: "peso", testo: "Quanto pesi adesso?", tipo: "numero", min: 30, max: 300, step: 0.1, unita: "kg" },
      { id: "sesso", testo: "Sesso", tipo: "scelta", opzioni: ["Uomo", "Donna", "Preferisco non dirlo"] }
    ] },
    { titolo: "Stile di vita", domande: [
      { id: "fumo", testo: "Sei un soggetto fumatore?", tipo: "si_no" },
      { id: "alcol", testo: "Bevi alcolici e/o superalcolici?", tipo: "scelta", opzioni: ["No", "Occasionalmente", "Spesso"] },
      { id: "sonno", testo: "Quante ore dormi di media ogni notte?", tipo: "numero", min: 3, max: 12, step: 0.5, unita: "ore" },
      { id: "stress", testo: "Quanto stress senti in questo periodo?", tipo: "scala", min: 1, max: 5, etichette: ["Molto poco", "Moltissimo"] },
      { id: "lavoro", testo: "Il tuo lavoro è prevalentemente…", tipo: "scelta", opzioni: ["Seduto", "In piedi", "In movimento", "Misto"] },
      { id: "passi", testo: "Quanti passi fai al giorno, più o meno?", tipo: "scelta", opzioni: ["Meno di 5.000", "5.000-8.000", "8.000-12.000", "Più di 12.000", "Non lo so"] },
      { id: "attivita_giornata", testo: "Che tipologia di attività svolgi nell'arco della giornata?", tipo: "testo" },
      { id: "impegni_extra", testo: "Hai impegni extra-lavorativi? Hobby, attività di volontariato?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") }
    ] },
    { titolo: "Salute", domande: [
      { id: "patologie_remote", testo: "Hai avuto patologie muscolo-scheletriche in passato?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") },
      { id: "patologie_attuali", testo: "Hai attualmente patologie muscolo-scheletriche temporanee?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") },
      { id: "operazioni", testo: "Hai subito operazioni muscolo-scheletriche?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali e quando?") },
      { id: "incidenti", testo: "Hai subito incidenti rilevanti?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali e quando?") },
      { id: "altre_patologie", testo: "Hai problemi al cuore, di pressione, diabete o altre patologie?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") },
      { id: "farmaci", testo: "Assumi farmaci?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") },
      { id: "dolori", testo: "Hai dolori che si ripresentano in questo periodo?", tipo: "si_no", dettaglio: SI_NO_QUALE("In quale zona e in quali momenti?") },
      { id: "difficolta_movimenti", testo: "Hai difficoltà a compiere determinati movimenti nel quotidiano?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") }
    ] },
    { titolo: "Allenamento", domande: [
      { id: "sport", testo: "Quali sport pratichi o hai praticato in passato?", tipo: "testo" },
      { id: "sport_livello", testo: "A che livello e con quale frequenza?", tipo: "testo" },
      { id: "altre_attivita", testo: "Oltre alla palestra fai altre attività, come cardio o sport?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali e quante volte a settimana?") },
      { id: "giorni", testo: "In quanti giorni a settimana vorresti allenarti?", tipo: "scelta", opzioni: ["2", "3", "4", "5", "6"] },
      { id: "giorni_preferiti", testo: "Quali giorni preferisci? Segna anche quelli fissi.", tipo: "multi", opzioni: ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"] },
      { id: "orario", testo: "A che ora ti alleni di solito?", tipo: "scelta", opzioni: ["Mattina", "Pausa pranzo", "Pomeriggio", "Sera", "Variabile"] },
      { id: "durata", testo: "In base ai tuoi impegni, quanto tempo riesci a dedicare a ogni sessione?", tipo: "scelta", opzioni: ["45 minuti", "1 ora", "1 ora e 15", "1 ora e 30", "Più di 1 ora e 30"] },
      { id: "dove", testo: "Dove ti alleni?", tipo: "scelta", opzioni: ["Palestra", "Casa", "Entrambi"] },
      { id: "attrezzatura", testo: "Che attrezzatura hai a disposizione? Se vai in palestra scrivi quale o i macchinari principali.", tipo: "testo" }
    ] },
    { titolo: "Alimentazione", domande: [
      { id: "dieta", testo: "Segui già un'alimentazione specifica?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quale?") },
      { id: "pasti", testo: "Quanti pasti fai al giorno?", tipo: "scelta", opzioni: ["2", "3", "4", "5", "6 o più"] },
      { id: "allergie", testo: "Hai allergie o intolleranze alimentari?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") },
      { id: "integratori", testo: "Prendi integratori?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali?") }
    ] },
    { titolo: "Ultime cose", domande: [
      { id: "obiettivo", testo: "Obiettivo della programmazione", tipo: "testo" },
      { id: "consenso", testo: "Acconsento al trattamento dei miei dati sulla salute da parte del mio coach, solo per preparare il mio programma di allenamento e alimentazione.", tipo: "consenso" }
    ] }
  ]
});

export const VALUTAZIONE = Object.freeze({
  kind: "valutazione",
  titolo: "Valutazione della scheda",
  intro: "La scheda è terminata. Le tue risposte servono a preparare la prossima: ci vogliono 3 minuti.",
  sezioni: [
    { titolo: "Com'è andata", domande: [
      { id: "voto", testo: "Che voto dai alla scheda appena terminata?", tipo: "scala", min: 1, max: 10, etichette: ["Pessima", "Perfetta"] },
      { id: "soddisfatto", testo: "Ti senti soddisfatto/a di quanto fatto durante quest'ultima programmazione?", tipo: "si_no", dettaglio: { se: "no", domanda: "Perché?" } },
      { id: "durata_ok", testo: "I tempi di durata di ogni sessione sono stati in linea con i tuoi impegni?", tipo: "si_no", dettaglio: { se: "no", domanda: "Perché?" } },
      { id: "congrui", testo: "Ritieni che esercizi, tecniche di esecuzione, intensità e durata siano congrui con gli obiettivi prefissati?", tipo: "si_no", dettaglio: { se: "no", domanda: "Perché?" } }
    ] },
    { titolo: "Esercizi", domande: [
      { id: "difficolta", testo: "C'è qualche esercizio che ti ha creato difficoltà nell'eseguirlo?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quale?") },
      { id: "carichi_fermi", testo: "C'è un esercizio che non ti ha permesso di aumentare i carichi?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quale e perché?") },
      { id: "non_piaciuto", testo: "C'è un esercizio che, al di là dell'esecuzione, non ti è piaciuto?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quale e perché?") },
      { id: "preferiti", testo: "Quali esercizi ti sono piaciuti di più e vorresti tenere?", tipo: "testo", facoltativa: true }
    ] },
    { titolo: "Corpo e recupero", domande: [
      { id: "articolari", testo: "Qualche esercizio ti ha creato problemi o fastidi a livello articolare?", tipo: "si_no", dettaglio: SI_NO_QUALE("Quali e dove?") },
      { id: "dolori_altrove", testo: "Hai avuto dolori o fastidi in zone del corpo non interessate dall'esercizio?", tipo: "si_no", dettaglio: SI_NO_QUALE("Dove e che dolore hai avvertito?") },
      { id: "recupero", testo: "Come recuperavi tra una seduta e l'altra?", tipo: "scelta", opzioni: ["Bene", "A volte arrivavo stanco/a", "Arrivavo spesso stanco/a o indolenzito/a"] },
      { id: "sonno_energia", testo: "Come sono stati sonno ed energia in questo periodo?", tipo: "scala", min: 1, max: 5, etichette: ["Pessimi", "Ottimi"] },
      { id: "alimentazione_ok", testo: "Ritieni che l'alimentazione che stai seguendo sia sufficiente per gestire al meglio gli allenamenti?", tipo: "si_no", dettaglio: { se: "no", domanda: "Perché?" } }
    ] },
    { titolo: "Prossima scheda", domande: [
      { id: "pronto", testo: "Ti senti pronto/a ad affrontare allenamenti più intensi e specifici nella prossima programmazione?", tipo: "si_no" },
      { id: "cambiamenti", testo: "Per la prossima scheda cambia qualcosa?", tipo: "multi", opzioni: ["Giorni disponibili", "Tempo per sessione", "Palestra o attrezzatura", "Niente"], dettaglioMulti: "Cosa cambia?" },
      { id: "proposte", testo: "C'è qualcosa che vorresti cambiare o aggiungere?", tipo: "testo", facoltativa: true },
      { id: "servizio", testo: "Ti ritieni in generale soddisfatto/a del servizio del tuo coach?", tipo: "si_no", dettaglio: { se: "no", domanda: "Perché?" } }
    ] }
  ]
});

export const QUESTIONARI = Object.freeze({ anamnesi: ANAMNESI, valutazione: VALUTAZIONE });

export function domande(def) { return def.sezioni.flatMap((s) => s.domande); }

const vuoto = (v) => v == null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);

// Serve il campo di dettaglio? (es. «Quali?» quando la risposta è sì)
export function chiedeDettaglio(d, valore) {
  if (d.tipo === "si_no" && d.dettaglio) return valore === d.dettaglio.se;
  if (d.tipo === "multi" && d.dettaglioMulti) return Array.isArray(valore) && valore.some((x) => x !== "Niente");
  return false;
}

// Errore della singola domanda ("" se va bene). risposte: { id: valore, [id+"_dettaglio"]: testo }
export function erroreDomanda(d, risposte) {
  const v = risposte?.[d.id];
  if (vuoto(v)) return d.facoltativa ? "" : d.tipo === "consenso" ? "Serve il consenso per continuare." : "Rispondi a questa domanda.";
  if (d.tipo === "numero") {
    const n = Number(String(v).replace(",", "."));
    if (!Number.isFinite(n) || n < d.min || n > d.max) return `Inserisci un valore tra ${d.min} e ${d.max}${d.unita ? " " + d.unita : ""}.`;
  }
  if (d.tipo === "scelta" && !d.opzioni.includes(v)) return "Scegli una delle opzioni.";
  if (d.tipo === "multi" && (!Array.isArray(v) || v.some((x) => !d.opzioni.includes(x)))) return "Scegli una o più opzioni.";
  if (d.tipo === "scala" && !(Number.isInteger(Number(v)) && v >= d.min && v <= d.max)) return "Scegli un valore.";
  if (d.tipo === "si_no" && v !== "si" && v !== "no") return "Rispondi sì o no.";
  if (d.tipo === "consenso" && v !== true) return "Serve il consenso per continuare.";
  if (typeof v === "string" && v.length > 2000) return "Risposta troppo lunga.";
  if (chiedeDettaglio(d, v) && vuoto(risposte[d.id + "_dettaglio"])) return "Specifica la risposta.";
  return "";
}

export function erroriSezione(def, i, risposte) {
  const out = {};
  for (const d of def.sezioni[i]?.domande || []) { const e = erroreDomanda(d, risposte); if (e) out[d.id] = e; }
  return out;
}

// Solo le risposte previste, pulite (niente dettaglio se non serve).
export function pulisciRisposte(def, risposte) {
  const out = {};
  for (const d of domande(def)) {
    let v = risposte?.[d.id];
    if (vuoto(v)) continue;
    if (d.tipo === "numero") v = Number(String(v).replace(",", "."));
    if (d.tipo === "scala") v = Number(v);
    if (typeof v === "string") v = v.trim().slice(0, 2000);
    out[d.id] = v;
    const det = risposte?.[d.id + "_dettaglio"];
    if (chiedeDettaglio(d, v) && !vuoto(det)) out[d.id + "_dettaglio"] = String(det).trim().slice(0, 2000);
  }
  return out;
}

// Risposta leggibile per il coach.
export function testoRisposta(d, risposte) {
  const v = risposte?.[d.id];
  if (vuoto(v)) return "—";
  let t;
  if (d.tipo === "si_no") t = v === "si" ? "Sì" : "No";
  else if (d.tipo === "consenso") t = v === true ? "Dato" : "Non dato";
  else if (d.tipo === "multi") t = v.join(", ");
  else if (d.tipo === "numero") t = String(v).replace(".", ",") + (d.unita ? " " + d.unita : "");
  else if (d.tipo === "scala") t = `${v} su ${d.max}`;
  else t = String(v);
  const det = risposte?.[d.id + "_dettaglio"];
  return det ? `${t} · ${det}` : t;
}

// Domande da evidenziare al coach (dolori, patologie, farmaci…): risposta «sì» a domande di salute.
const ATTENZIONE = new Set(["patologie_remote", "patologie_attuali", "operazioni", "incidenti", "altre_patologie", "farmaci", "dolori", "difficolta_movimenti", "allergie", "articolari", "dolori_altrove"]);
export function daNotare(d, risposte) { return ATTENZIONE.has(d.id) && risposte?.[d.id] === "si"; }
