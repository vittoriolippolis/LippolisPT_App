import { clientInviteCall, supabase } from "./supabase.mjs";

const form = document.getElementById("registration");
const status = document.getElementById("inviteStatus");
const token = new URLSearchParams(location.hash.slice(1)).get("token") || new URLSearchParams(location.search).get("token");
const birth = form.querySelector('[name="birthDate"]');
if (birth) { const d = new Date(); d.setFullYear(d.getFullYear() - 10); birth.max = d.toLocaleDateString("sv-SE"); }

async function checkInvite() {
  try {
    if (!token) throw new Error("Apri il link di invito ricevuto dal tuo PT.");
    await clientInviteCall("check", token);
    form.hidden = false;
    status.textContent = "";
  } catch (error) {
    status.textContent = error.message;
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector("button");
  const fields = Object.fromEntries(new FormData(form));
  button.disabled = true;
  status.textContent = "Creazione account…";
  try {
    await clientInviteCall("register", token, fields);
    history.replaceState(null, "", location.pathname);
    form.reset();
    form.hidden = true;
    const { error } = await supabase.auth.signInWithPassword({ email: fields.email.trim().toLowerCase(), password: fields.password });
    if (error) {
      status.textContent = "Account creato. Accedi con l’email e la password che hai scelto.";
      return;
    }
    window.LippolisInstalla?.segnaDopoRegistrazione?.();
    location.replace("athlete.html");
  } catch (error) {
    status.textContent = form.hidden ? "Account creato. Accedi con l’email e la password che hai scelto." : error.message;
  } finally {
    button.disabled = false;
  }
});

// Link aperto dentro Instagram/WhatsApp ecc.: da lì non si installa l'app e la sessione resterebbe chiusa
// in quel browser. Proponiamo subito di passare a Chrome (Android) o Safari (iPhone), con lo stesso invito.
function avvisoBrowserInterno() {
  const L = window.LippolisInstalla;
  const box = document.getElementById("inAppAvviso");
  if (!L || !box || !token) return;
  const amb = L.ambiente();
  if (!amb.inApp || amb.os === "altro") return;
  const dove = L.nomeBrowserConsigliato(amb);
  const href = location.origin + location.pathname + "?token=" + encodeURIComponent(token);
  box.querySelector("[data-dove]").textContent = dove;
  box.querySelector("[data-app]").textContent = amb.inApp;
  const link = box.querySelector("a");
  link.href = L.linkBrowserEsterno(amb, href);
  link.textContent = "Apri in " + dove;
  box.querySelector("button").onclick = async () => {
    try { await navigator.clipboard.writeText(href); box.querySelector("small").textContent = "Link copiato: incollalo in " + dove + "."; }
    catch { box.querySelector("small").textContent = href; }
  };
  box.hidden = false;
}

avvisoBrowserInterno();
void checkInvite();
