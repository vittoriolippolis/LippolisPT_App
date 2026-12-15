// Compilazione di un questionario nell'app del cliente: una sezione per pagina, barra di avanzamento,
// bozza salvata sul telefono, invio finale. Le domande arrivano da questionari.mjs.
import { erroriSezione, chiedeDettaglio, pulisciRisposte, VERSIONE } from "./questionari.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const leggi = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const CSS = `
/* Sfondo e testi dai colori del tema dell'app (chiaro o scuro): mai --bg, che è lo sfondo esterno su PC. */
.qz{position:fixed; inset:0; z-index:10001; display:flex; flex-direction:column; background:var(--device,#F2F4F3); color:var(--text,#151A19); font-family:inherit;}
.qz-top{padding:calc(14px + env(safe-area-inset-top)) 18px 12px; border-bottom:1px solid var(--line-soft,#E3E8E6); background:var(--surface,#fff);}
.qz-riga{display:flex; align-items:center; gap:10px;}
.qz-riga h2{flex:1; margin:0; font-size:18px; font-weight:600; color:var(--text,#151A19);}
.qz-x{width:44px; height:44px; border-radius:10px; border:1px solid var(--line,#D5DCDA); background:var(--surface2,#F0F3F2); color:var(--text,#151A19); font:inherit; font-size:20px; line-height:1; cursor:pointer; touch-action:manipulation;}
.qz-barra{height:6px; border-radius:3px; background:var(--surface2,#F0F3F2); margin-top:12px; overflow:hidden;}
.qz-barra i{display:block; height:100%; border-radius:3px; background:var(--accent,#12c7a2); transition:width .3s var(--ease,ease);}
.qz-passo{margin-top:7px; font-size:12.5px; color:var(--muted,#55605D);}
.qz-corpo{flex:1; overflow:auto; padding:18px 16px 28px; -webkit-overflow-scrolling:touch;}
.qz-intro{margin:0 0 18px; padding:13px 15px; border-radius:14px; background:var(--accent-soft,rgba(18,199,162,.13)); color:var(--text,#151A19); border:1px solid var(--line-soft,#E3E8E6); font-size:14.5px; line-height:1.5;}
.qz-sez{font-size:22px; font-weight:600; margin:2px 2px 14px; color:var(--text,#151A19);}
/* ogni domanda in una card */
.qz-d{margin:0 0 12px; padding:15px 14px 16px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--line-soft,#E3E8E6);}
.qz-d legend,.qz-d label.qz-q{display:block; font-size:15.5px; font-weight:600; line-height:1.4; margin-bottom:12px; padding:0; color:var(--text,#151A19);}
.qz-d legend{float:left; width:100%;} .qz-d legend+*{clear:both;}
.qz-opz{display:flex; flex-wrap:wrap; gap:8px;}
.qz-opz label{position:relative; touch-action:manipulation;}
.qz-opz input{position:absolute; opacity:0; inset:0; margin:0; cursor:pointer;}
.qz-opz span{display:inline-flex; align-items:center; justify-content:center; min-height:46px; padding:0 16px; border-radius:12px; border:1.5px solid var(--line,#D5DCDA); background:var(--surface2,#F0F3F2); color:var(--text,#151A19); font-size:15px; font-weight:500; cursor:pointer; transition:background .15s var(--ease,ease), border-color .15s var(--ease,ease), color .15s var(--ease,ease);}
.qz-opz input:checked+span{border-color:var(--accent,#12c7a2); background:var(--accent,#12c7a2); color:var(--on-accent,#04231b); font-weight:600;}
.qz-opz input:focus-visible+span{outline:2px solid var(--accent,#12c7a2); outline-offset:2px;}
/* Sì/No (e scelte brevi): due blocchi uguali a tutta larghezza */
.qz-opz.due{display:grid; grid-template-columns:1fr 1fr;} .qz-opz.due label,.qz-opz.due span{width:100%;}
/* voto da 1 a 10: due file da cinque, quadrati grandi */
.qz-scala{display:grid; gap:8px;}
.qz-scala .qz-opz{display:grid; grid-template-columns:repeat(5,1fr); gap:8px;}
.qz-scala .qz-opz span{width:100%; padding:0; min-height:48px; font-family:var(--mono,ui-monospace,monospace); font-size:16px;}
.qz-scala small{display:flex; justify-content:space-between; font-size:12px; color:var(--muted,#55605D); padding:0 2px;}
.qz-in,.qz-ta{width:100%; box-sizing:border-box; border-radius:12px; border:1.5px solid var(--line,#D5DCDA); background:var(--surface2,#F0F3F2); color:var(--text,#151A19); font:inherit; font-size:16px; padding:12px 13px;}
.qz-in:focus,.qz-ta:focus{outline:none; border-color:var(--accent,#12c7a2); box-shadow:0 0 0 3px var(--accent-soft,rgba(18,199,162,.2));}
.qz-in::placeholder,.qz-ta::placeholder{color:var(--muted2,#76807D);}
.qz-num{display:flex; align-items:center; gap:10px;} .qz-num .qz-in{max-width:140px;} .qz-num span{color:var(--muted,#55605D);}
.qz-ta{min-height:90px; resize:vertical; line-height:1.45;}
.qz-det{margin-top:12px;} .qz-det label{display:block; font-size:13.5px; color:var(--muted,#55605D); margin-bottom:6px;}
.qz-cons{display:flex; gap:12px; align-items:flex-start; font-size:14.5px; line-height:1.5; color:var(--text,#151A19);}
.qz-cons input{width:24px; height:24px; margin:0; accent-color:var(--accent,#12c7a2); flex:0 0 auto;}
.qz-err{margin-top:8px; font-size:13px; color:var(--danger-ink,#C0392B);}
.qz-d.errore{border-color:var(--danger,#E5533D);}
.qz-d.errore .qz-opz span,.qz-d.errore .qz-in,.qz-d.errore .qz-ta{border-color:var(--danger,#E5533D);}
.qz-fondo{display:flex; gap:10px; padding:12px 16px calc(12px + env(safe-area-inset-bottom)); border-top:1px solid var(--line-soft,#E3E8E6); background:var(--surface,#fff);}
.qz-fondo button{flex:1; min-height:50px; border-radius:12px; font:inherit; font-size:16px; font-weight:600; cursor:pointer; touch-action:manipulation;}
.qz-ind{flex:0 0 34%!important; border:1.5px solid var(--line,#D5DCDA); background:var(--surface2,#F0F3F2); color:var(--text,#151A19);}
.qz-av{border:0; background:var(--accent,#12c7a2); color:var(--on-accent,#04231b);}
.qz-av:disabled{opacity:.6;}
.qz-stato{font-size:13px; color:var(--danger-ink,#C0392B); padding:8px 18px; background:var(--surface,#fff);}
.qz-fine{display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:10px; min-height:60vh;}
.qz-fine .qz-ok{width:76px; height:76px; border-radius:50%; display:grid; place-items:center; background:var(--accent,#12c7a2); color:var(--on-accent,#04231b); font-size:36px;}
.qz-fine h3{font-size:22px; font-weight:600; margin:6px 0 0; color:var(--text,#151A19);} .qz-fine p{margin:0; color:var(--muted,#55605D); line-height:1.5; max-width:320px;}
@media (prefers-reduced-motion: reduce){ .qz-barra i,.qz-opz span{transition:none;} }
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
  const due = !multi && d.tipo !== "scala" && opz.length === 2 && opz.every(([, lab]) => String(lab).length <= 14);
  const html = `<div class="qz-opz${due ? " due" : ""}">${opz.map(([val, lab]) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${nome}" data-id="${d.id}" value="${esc(val)}" ${multi ? (Array.isArray(v) && v.includes(val) ? "checked" : "") : (String(v) === String(val) ? "checked" : "")}><span>${esc(lab)}</span></label>`).join("")}</div>`;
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
