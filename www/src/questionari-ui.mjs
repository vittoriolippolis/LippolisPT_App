// Compilazione di un questionario nell'app del cliente: una sezione per pagina, barra di avanzamento,
// bozza salvata sul telefono, invio finale. Le domande arrivano da questionari.mjs.
import { erroriSezione, chiedeDettaglio, pulisciRisposte, VERSIONE } from "./questionari.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const leggi = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const CSS = `
.qz{position:fixed; inset:0; z-index:10001; display:flex; flex-direction:column; background:var(--bg,#121514); color:var(--text,#ecefee); font-family:inherit;}
.qz-top{padding:calc(14px + env(safe-area-inset-top)) 18px 10px; border-bottom:1px solid var(--line-soft,#2a302e); background:var(--surface,#1a1e1d);}
.qz-riga{display:flex; align-items:center; gap:10px;}
.qz-riga h2{flex:1; margin:0; font-size:17px; font-weight:600;}
.qz-x{width:38px; height:38px; border-radius:10px; border:1px solid var(--line-soft,#2a302e); background:transparent; color:inherit; font:inherit; font-size:18px; cursor:pointer;}
.qz-barra{height:5px; border-radius:3px; background:var(--surface2,#232826); margin-top:10px; overflow:hidden;}
.qz-barra i{display:block; height:100%; background:var(--accent,#12c7a2); transition:width .25s ease;}
.qz-passo{margin-top:6px; font-size:12px; color:var(--muted,#a3aca9);}
.qz-corpo{flex:1; overflow:auto; padding:18px 18px 24px; -webkit-overflow-scrolling:touch;}
.qz-intro{margin:0 0 16px; padding:12px 14px; border-radius:12px; background:var(--accent-soft,rgba(18,199,162,.13)); font-size:14px; line-height:1.45;}
.qz-sez{font-size:21px; font-weight:600; margin:0 0 14px;}
.qz-d{margin:0 0 18px; border:0; padding:0;}
.qz-d legend,.qz-d>label.qz-q{display:block; font-size:15px; font-weight:500; line-height:1.4; margin-bottom:9px; padding:0;}
.qz-opz{display:flex; flex-wrap:wrap; gap:8px;}
.qz-opz label{position:relative;}
.qz-opz input{position:absolute; opacity:0; inset:0; margin:0;}
.qz-opz span{display:inline-flex; align-items:center; min-height:42px; padding:0 15px; border-radius:11px; border:1px solid var(--line,#343b39); background:var(--surface,#1a1e1d); font-size:14px; font-weight:500; cursor:pointer;}
.qz-opz input:checked+span{border-color:var(--accent,#12c7a2); background:var(--accent-soft,rgba(18,199,162,.16)); color:var(--accent-ink,#5fe3c6);}
.qz-opz input:focus-visible+span{outline:2px solid var(--accent,#12c7a2); outline-offset:2px;}
.qz-scala{display:grid; gap:6px;} .qz-scala .qz-opz{flex-wrap:nowrap;} .qz-scala .qz-opz label{flex:1;} .qz-scala .qz-opz span{justify-content:center; padding:0; width:100%;}
.qz-scala small{display:flex; justify-content:space-between; font-size:11.5px; color:var(--muted,#a3aca9);}
.qz-in,.qz-ta{width:100%; box-sizing:border-box; border-radius:11px; border:1px solid var(--line,#343b39); background:var(--surface,#1a1e1d); color:inherit; font:inherit; font-size:16px; padding:11px 12px;}
.qz-num{display:flex; align-items:center; gap:10px;} .qz-num .qz-in{max-width:140px;} .qz-num span{color:var(--muted,#a3aca9);}
.qz-ta{min-height:84px; resize:vertical; line-height:1.4;}
.qz-det{margin-top:9px;} .qz-det label{display:block; font-size:13px; color:var(--muted,#a3aca9); margin-bottom:5px;}
.qz-cons{display:flex; gap:12px; align-items:flex-start; padding:12px; border-radius:12px; border:1px solid var(--line,#343b39); font-size:14px; line-height:1.45;}
.qz-cons input{width:22px; height:22px; margin:1px 0 0; accent-color:var(--accent,#12c7a2); flex:0 0 auto;}
.qz-err{margin-top:6px; font-size:12.5px; color:#ff8a7a;}
.qz-d.errore .qz-opz span,.qz-d.errore .qz-in,.qz-d.errore .qz-ta,.qz-d.errore .qz-cons{border-color:#ff8a7a;}
.qz-fondo{display:flex; gap:10px; padding:12px 18px calc(12px + env(safe-area-inset-bottom)); border-top:1px solid var(--line-soft,#2a302e); background:var(--surface,#1a1e1d);}
.qz-fondo button{flex:1; min-height:48px; border-radius:12px; font:inherit; font-size:15px; font-weight:600; cursor:pointer;}
.qz-ind{flex:0 0 34%!important; border:1px solid var(--line,#343b39); background:transparent; color:inherit;}
.qz-av{border:0; background:var(--accent,#12c7a2); color:var(--on-accent,#04231b);}
.qz-av:disabled{opacity:.6;}
.qz-stato{font-size:13px; color:#ff8a7a; padding:0 18px 8px; background:var(--surface,#1a1e1d);}
.qz-fine{display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:10px; min-height:60vh;}
.qz-fine .qz-ok{width:72px; height:72px; border-radius:50%; display:grid; place-items:center; background:var(--accent-soft,rgba(18,199,162,.16)); color:var(--accent-ink,#5fe3c6); font-size:34px;}
.qz-fine h3{font-size:21px; font-weight:600; margin:6px 0 0;} .qz-fine p{margin:0; color:var(--muted,#a3aca9); line-height:1.45; max-width:320px;}
@media (prefers-reduced-motion: reduce){ .qz-barra i{transition:none;} }
`;

function campo(d, r) {
  const v = r[d.id];
  const nome = "qz_" + d.id;
  if (d.tipo === "numero") {
    return `<label class="qz-q" for="${nome}">${esc(d.testo)}</label><div class="qz-num"><input class="qz-in" id="${nome}" data-id="${d.id}" type="text" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(v ?? "")}"><span>${esc(d.unita || "")}</span></div>`;
  }
  if (d.tipo === "testo") {
    return `<label class="qz-q" for="${nome}">${esc(d.testo)}${d.facoltativa ? ' <small style="color:var(--muted)">(facoltativa)</small>' : ""}</label><textarea class="qz-ta" id="${nome}" data-id="${d.id}" maxlength="2000">${esc(v ?? "")}</textarea>`;
  }
  if (d.tipo === "consenso") {
    return `<label class="qz-cons"><input type="checkbox" data-id="${d.id}" ${v === true ? "checked" : ""}><span>${esc(d.testo)}</span></label>`;
  }
  const opz = d.tipo === "si_no" ? [["si", "Sì"], ["no", "No"]]
    : d.tipo === "scala" ? Array.from({ length: d.max - d.min + 1 }, (_, i) => [d.min + i, String(d.min + i)])
    : d.opzioni.map((o) => [o, o]);
  const multi = d.tipo === "multi";
  const html = `<div class="qz-opz">${opz.map(([val, lab]) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${nome}" data-id="${d.id}" value="${esc(val)}" ${multi ? (Array.isArray(v) && v.includes(val) ? "checked" : "") : (String(v) === String(val) ? "checked" : "")}><span>${esc(lab)}</span></label>`).join("")}</div>`;
  const corpo = d.tipo === "scala" ? `<div class="qz-scala">${html}<small><span>${esc(d.etichette?.[0] || "")}</span><span>${esc(d.etichette?.[1] || "")}</span></small></div>` : html;
  const domDet = d.dettaglio?.domanda || d.dettaglioMulti;
  const det = domDet ? `<div class="qz-det" data-det="${d.id}" ${chiedeDettaglio(d, v) ? "" : "hidden"}><label for="${nome}_d">${esc(domDet)}</label><textarea class="qz-ta" id="${nome}_d" data-id="${d.id}_dettaglio" maxlength="2000">${esc(r[d.id + "_dettaglio"] ?? "")}</textarea></div>` : "";
  return `<fieldset class="qz-d-in" style="border:0;margin:0;padding:0"><legend>${esc(d.testo)}</legend>${corpo}${det}</fieldset>`;
}

/**
 * Apre il questionario a tutto schermo.
 * def: ANAMNESI | VALUTAZIONE · obbligatorio: senza tasto per chiudere · bozzaKey: chiave localStorage
 * invia(risposte): Promise · alFine(): chiamata dopo «Fatto»
 */
export function apriQuestionario({ def, obbligatorio = false, bozzaKey, invia, alFine, sottotitolo = "" }) {
  if (!document.getElementById("qz-css")) { const s = document.createElement("style"); s.id = "qz-css"; s.textContent = CSS; document.head.appendChild(s); }
  document.querySelector(".qz")?.remove();
  const bozza = leggi(bozzaKey) || {};
  const r = bozza.risposte || {};
  let passo = Math.min(bozza.passo || 0, def.sezioni.length - 1);
  const el = document.createElement("div");
  el.className = "qz"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "qzTitolo");
  document.body.appendChild(el);
  const salva = () => scrivi(bozzaKey, { passo, risposte: r });

  function leggiCampi() {
    el.querySelectorAll("[data-id]").forEach((inp) => {
      const id = inp.dataset.id;
      if (inp.type === "checkbox" && inp.closest(".qz-cons")) r[id] = inp.checked || undefined;
      else if (inp.type === "checkbox") r[id] = [...el.querySelectorAll(`input[data-id="${id}"]:checked`)].map((x) => x.value);
      else if (inp.type === "radio") { const c = el.querySelector(`input[data-id="${id}"]:checked`); if (c) r[id] = /^\d+$/.test(c.value) && c.closest(".qz-scala") ? Number(c.value) : c.value; }
      else r[id] = inp.value;
    });
  }

  function disegna(errori = {}) {
    const sez = def.sezioni[passo];
    const tot = def.sezioni.length;
    el.innerHTML = `<div class="qz-top"><div class="qz-riga"><h2 id="qzTitolo">${esc(def.titolo)}</h2>${obbligatorio ? "" : '<button type="button" class="qz-x" aria-label="Chiudi, riprendi dopo">×</button>'}</div>
      <div class="qz-barra" aria-hidden="true"><i style="width:${Math.round(((passo + 1) / tot) * 100)}%"></i></div><div class="qz-passo">${esc(sottotitolo ? sottotitolo + " · " : "")}Parte ${passo + 1} di ${tot}</div></div>
      <div class="qz-corpo">${passo === 0 ? `<p class="qz-intro">${esc(def.intro)}</p>` : ""}<h3 class="qz-sez">${esc(sez.titolo)}</h3>
      ${sez.domande.map((d) => `<div class="qz-d${errori[d.id] ? " errore" : ""}" data-dom="${d.id}">${campo(d, r)}${errori[d.id] ? `<div class="qz-err" role="alert">${esc(errori[d.id])}</div>` : ""}</div>`).join("")}</div>
      <div class="qz-stato" role="status" hidden></div>
      <div class="qz-fondo">${passo > 0 ? '<button type="button" class="qz-ind">Indietro</button>' : ""}<button type="button" class="qz-av">${passo === tot - 1 ? "Invia" : "Avanti"}</button></div>`;
    el.querySelector(".qz-x")?.addEventListener("click", () => { leggiCampi(); salva(); el.remove(); });
    el.querySelector(".qz-ind")?.addEventListener("click", () => { leggiCampi(); passo--; salva(); disegna(); el.querySelector(".qz-corpo").scrollTop = 0; });
    el.querySelector(".qz-av").addEventListener("click", avanti);
    const primo = Object.keys(errori)[0];
    if (primo) el.querySelector(`[data-dom="${primo}"]`)?.scrollIntoView({ block: "center" });
  }

  async function avanti() {
    leggiCampi();
    const err = erroriSezione(def, passo, r);
    if (Object.keys(err).length) { disegna(err); return; }
    if (passo < def.sezioni.length - 1) { passo++; salva(); disegna(); el.querySelector(".qz-corpo").scrollTop = 0; return; }
    const btn = el.querySelector(".qz-av"), stato = el.querySelector(".qz-stato");
    btn.disabled = true; btn.textContent = "Invio…";
    try {
      await invia(pulisciRisposte(def, r), VERSIONE);
      scrivi(bozzaKey, null);
      el.querySelector(".qz-corpo").innerHTML = `<div class="qz-fine"><div class="qz-ok" aria-hidden="true">✓</div><h3>Grazie, inviato!</h3><p>${def.kind === "anamnesi" ? "Il tuo coach ha ricevuto le risposte e preparerà la tua scheda." : "Il tuo coach userà le tue risposte per preparare la prossima scheda."}</p></div>`;
      el.querySelector(".qz-fondo").innerHTML = '<button type="button" class="qz-av">Fatto</button>';
      el.querySelector(".qz-top .qz-x")?.remove();
      el.querySelector(".qz-fondo .qz-av").addEventListener("click", () => { el.remove(); alFine?.(); });
    } catch (e) {
      btn.disabled = false; btn.textContent = "Invia";
      stato.hidden = false; stato.textContent = "Invio non riuscito. Controlla la connessione e riprova.";
    }
  }
  el.addEventListener("change", (e) => {
    const id = e.target?.dataset?.id; if (!id) return;
    leggiCampi(); salva();
    const d = def.sezioni[passo].domande.find((x) => x.id === id); const box = d && el.querySelector(`[data-det="${id}"]`);
    if (box) box.hidden = !chiedeDettaglio(d, r[id]);
  });
  el.addEventListener("input", () => { leggiCampi(); salva(); });
  disegna();
  return el;
}
