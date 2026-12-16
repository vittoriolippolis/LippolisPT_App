// supabase-js 2.120.1 incluso nel sito (prima da esm.sh: a ogni apertura risolveva la versione e scaricava più file).
import { createClient } from "../vendor/supabase-js-2.120.1.mjs";

const config = window.LIPPOLIS_SUPABASE_CONFIG || {};
const missing = ["url", "publishableKey"].filter(
  (key) => !config[key] || /^(LA_TUA_|IL_TUO_)/.test(String(config[key]))
);

export const supabaseConfigured = missing.length === 0;
export const missingSupabaseKeys = missing;
// Il rinnovo dell'accesso non aveva un tempo massimo: se restava appeso (telefono che sospende la pagina,
// rete che cambia) bloccava per sempre tutte le richieste successive. Dopo 10 secondi si interrompe e riprova.
function fetchConLimite(input, init = {}) {
  const url = typeof input === "string" ? input : input?.url || String(input);
  if (!url.includes("/auth/v1/")) return fetch(input, init);
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 10000);
  if (init.signal?.aborted) ctrl.abort(); else init.signal?.addEventListener("abort", () => ctrl.abort(), { once: true });
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}
export const supabase = supabaseConfigured
  ? createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { fetch: fetchConLimite }
    })
  : null;

export function assertSupabaseConfigured() {
  if (!supabaseConfigured) throw new Error(`Configurazione Supabase incompleta: ${missing.join(", ")}`);
}

export function profileFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    displayName: row.display_name,
    email: row.email,
    role: row.role,
    trainerId: row.trainer_id,
    status: row.status,
    onboardingComplete: row.onboarding_complete,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    suspendedAt: row.suspended_at,
    birthDate: row.birth_date || null
  };
}

export function rowFromProfile(value) {
  return {
    first_name: String(value.firstName || "").trim(),
    last_name: String(value.lastName || "").trim(),
    display_name: String(value.displayName || "").trim(),
    updated_at: new Date().toISOString()
  };
}

export function normalizeUser(user) {
  return user ? { ...user, uid: user.id, emailVerified: Boolean(user.email_confirmed_at) } : null;
}

export async function adminCall(action, payload = {}) {
  assertSupabaseConfigured();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("Accesso richiesto."), { code: "unauthenticated" });
  const response = await fetch(`${config.url}/functions/v1/admin-api`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      apikey: config.publishableKey
    },
    body: JSON.stringify({ action, ...payload })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(body.error || "Operazione non riuscita."), { code: body.code || `http-${response.status}` });
  return body.data;
}

export async function clientInviteCall(action, token, fields = {}) {
  assertSupabaseConfigured();
  const response = await fetch(`${config.url}/functions/v1/client-invite`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: config.publishableKey },
    body: JSON.stringify({ ...fields, action, token })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Registrazione momentaneamente non disponibile.");
  return body;
}
