// Compilazione di un questionario nell'app del cliente: una sezione per pagina, barra di avanzamento,
// bozza salvata sul telefono, invio finale. Le domande arrivano da questionari.mjs.
import { erroriSezione, chiedeDettaglio, pulisciRisposte, VERSIONE } from "./questionari.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const leggi = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const CSS = `
/* Sfondo e testi dai colori del tema dell'app (chiaro o scuro): mai --bg, che è lo sfondo esterno su PC. */
.qz{position:fixed; inset:0; z-index:10001; display:flex; flex-direction:column; background:var(--device,#D9F1EE); color:var(--text,#0C1716); font-family:var(--txt,inherit); -webkit-font-smoothing:antialiased;}
.qz>*{width:100%; max-width:620px; margin-inline:auto;}
.qz-top{padding:calc(14px + env(safe-area-inset-top)) 22px 12px;}
.qz-riga{display:flex; align-items:center; gap:12px; min-height:44px;}
.qz-riga h2{flex:1; margin:0; font:600 17px/1.2 var(--disp,inherit); color:var(--text,#0C1716);}
.qz-x{width:44px; height:44px; margin-right:-6px; border:0; border-radius:50%; background:var(--surface,#fff); color:var(--text,#0C1716); font:400 28px/1 var(--txt,inherit); cursor:pointer; touch-action:manipulation;}
.qz-barra{height:7px; border-radius:4px; background:var(--line-soft,rgba(8,28,26,.11)); margin-top:10px; overflow:hidden;}
.qz-barra i{display:block; height:100%; border-radius:4px; background:var(--accent,#12c7a2); transition:width .3s var(--ease,ease);}
.qz-passo{margin-top:9px; font-size:15px; color:var(--muted,#435753);}
.qz-corpo{flex:1; overflow:auto; padding:12px 14px 26px; -webkit-overflow-scrolling:touch; scrollbar-width:none; -webkit-mask-image:linear-gradient(to bottom,transparent,#000 12px,#000 calc(100% - 18px),transparent); mask-image:linear-gradient(to bottom,transparent,#000 12px,#000 calc(100% - 18px),transparent);} .qz-corpo::-webkit-scrollbar{display:none;}
.qz-intro{margin:0 0 20px; padding:17px 18px; border-radius:26px; background:var(--tinta-pagina,var(--accent-soft,#B8EEE3)); color:var(--text,#0C1716); font-size:16px; line-height:1.45;}
.qz-sez{margin:10px 8px 16px; font:600 34px/1.06 var(--disp,inherit); letter-spacing:-.02em; color:var(--text,#0C1716);}
/* ogni domanda in un riquadro */
.qz-d{margin:0 0 9px; padding:18px 16px; border-radius:28px; background:var(--surface,#fff); border:1.5px solid transparent;}
.qz-d legend,.qz-d label.qz-q{display:block; font:600 18px/1.3 var(--disp,inherit); margin-bottom:14px; padding:0 2px; color:var(--text,#0C1716);}
.qz-d label.qz-q small{font:400 15px/1.3 var(--txt,inherit);}
.qz-d legend{float:left; width:100%;} .qz-d legend+*{clear:both;}
.qz-opz{display:flex; flex-wrap:wrap; gap:8px;}
.qz-opz label{position:relative; touch-action:manipulation;}
.qz-opz input{position:absolute; opacity:0; inset:0; margin:0; cursor:pointer;}
.qz-opz span{display:inline-flex; align-items:center; justify-content:center; min-height:50px; padding:8px 20px; border-radius:25px; background:var(--surface2,#E4F1F0); color:var(--text,#0C1716); font-size:16px; line-height:1.25; font-weight:500; cursor:pointer; transition:background .15s var(--ease,ease), color .15s var(--ease,ease);}
.qz-opz input:checked+span{background:var(--accent,#12c7a2); color:var(--on-accent,#042a22); font-weight:600;}
.qz-opz input:focus-visible+span{outline:2px solid var(--accent-ink,#06604d); outline-offset:2px;}
/* Sì/No (e scelte brevi): due blocchi uguali a tutta larghezza */
.qz-opz.due{display:grid; grid-template-columns:1fr 1fr;} .qz-opz.due label,.qz-opz.due span{width:100%;}
/* voto da 1 a 10: due file da cinque, tasti grandi */
.qz-scala{display:grid; gap:10px;}
.qz-scala .qz-opz{display:grid; grid-template-columns:repeat(5,1fr); gap:7px;}
.qz-scala .qz-opz span{width:100%; min-height:56px; padding:0; border-radius:20px; font:600 21px/1 var(--disp,inherit);}
.qz-scala small{display:flex; justify-content:space-between; gap:16px; font-size:14px; color:var(--muted,#435753); padding:0 4px;} .qz-scala small span:last-child{text-align:right;}
.qz-in,.qz-ta{width:100%; box-sizing:border-box; border-radius:20px; border:1px solid var(--line-soft,rgba(8,28,26,.11)); background:var(--surface2,#E4F1F0); color:var(--text,#0C1716); font:500 17px/1.35 var(--txt,inherit); padding:14px 16px;}
.qz-in:focus,.qz-ta:focus{outline:none; border-color:var(--accent,#12c7a2); box-shadow:0 0 0 1px var(--accent,#12c7a2);}
.qz-in::placeholder,.qz-ta::placeholder{color:var(--muted,#435753);}
.qz-num{display:flex; align-items:center; gap:12px;} .qz-num .qz-in{max-width:150px; height:58px; font:600 24px/1 var(--disp,inherit);} .qz-num span{font-size:17px; color:var(--muted,#435753);}
.qz-ta{min-height:96px; resize:vertical; line-height:1.4;}
.qz-det{margin-top:16px;} .qz-det label{display:block; font-size:15px; color:var(--text,#0C1716); margin:0 2px 8px;}
.qz-cons{display:flex; gap:14px; align-items:flex-start; font-size:16px; line-height:1.45; color:var(--text,#0C1716);}
.qz-cons input{width:26px; height:26px; margin:0; accent-color:var(--accent,#12c7a2); flex:0 0 auto;}
.qz-err{margin:12px 2px 0; font-size:15px; font-weight:500; color:var(--danger-ink,#A3262D);}
.qz-d.errore{border-color:var(--danger,#C8333A);}
.qz-fondo{display:flex; gap:8px; padding:10px 14px calc(14px + env(safe-area-inset-bottom));}
.qz-fondo button{flex:1; min-height:62px; border-radius:31px; font:600 19px/1 var(--disp,inherit); cursor:pointer; touch-action:manipulation; transition:transform .16s var(--ease,ease);} .qz-fondo button:active{transform:scale(.98);}
.qz-ind{flex:0 0 36%!important; border:0; background:var(--surface,#fff); color:var(--text,#0C1716);}
.qz-av{border:0; background:var(--accent,#12c7a2); color:var(--on-accent,#042a22); box-shadow:inset 0 1px 0 rgba(255,255,255,.4);}
.qz-av:disabled{opacity:.6;}
.qz-stato{box-sizing:border-box; padding:6px 24px; font-size:15px; font-weight:500; color:var(--danger-ink,#A3262D);}
.qz-fine{display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:10px; min-height:60vh;}
.qz-fine .qz-ok{width:104px; height:104px; margin-bottom:12px; border-radius:50%; display:grid; place-items:center; background:var(--accent,#12c7a2); color:var(--on-accent,#042a22); font-size:46px;}
.qz-fine h3{margin:0; font:600 34px/1.08 var(--disp,inherit); letter-spacing:-.02em; color:var(--text,#0C1716);} .qz-fine p{margin:0; max-width:320px; font-size:17px; line-height:1.45; color:var(--muted,#435753);}
@media (prefers-reduced-motion: reduce){ .qz-barra i,.qz-opz span,.qz-fondo button{transition:none;} }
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
