/**
 * Capacité de chaque personne sur un projet (vue « Charge ») : la part de ses
 * jours travaillés qu'elle consacre au projet, en %. 100 % par défaut, donc
 * seules les exceptions sont gardées. Une ligne `capacity` de l'onglet
 * Settings, en JSON { clé de la personne: % } ; la clé est l'e-mail en
 * minuscules, ou le nom pour un responsable saisi en texte libre.
 */

export type Capacity = Record<string, number>;

export const DEFAULT_CAPACITY = 100;

/** Clé d'une personne : son e-mail, sinon son nom, en minuscules. */
export function personKey(p: { name?: string; email?: string }): string {
  return String((p && (p.email || p.name)) || '').trim().toLowerCase();
}

function pct(v: unknown): number | null {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Math.round(Number(String(v).trim().replace(',', '.').replace('%', '')));
  return isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

/** Valeur lue dans Settings → table propre ; ce qui n'est pas lisible est ignoré. */
export function parseCapacity(value: unknown): Capacity {
  let raw: unknown = value;
  if (typeof value === 'string') {
    try { raw = value.trim() ? JSON.parse(value) : {}; } catch { raw = {}; }
  }
  const out: Capacity = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw as Record<string, unknown>).forEach(k => {
    const key = String(k).trim().toLowerCase();
    const v = pct((raw as Record<string, unknown>)[k]);
    if (key && v !== null && v !== DEFAULT_CAPACITY) out[key] = v;
  });
  return out;
}

/**
 * Applique une saisie { clé: % } : null, vide ou 100 revient au défaut.
 * Une valeur hors de 0-100 est refusée.
 */
export function mergeCapacity(current: Capacity, changes: Record<string, unknown>): Capacity {
  const out: Capacity = { ...current };
  Object.keys(changes || {}).forEach(k => {
    const key = String(k).trim().toLowerCase();
    if (!key) return;
    const raw = changes[k];
    if (raw === null || raw === undefined || String(raw).trim() === '') { delete out[key]; return; }
    const v = pct(raw);
    if (v === null) throw new Error('La capacité est un pourcentage entre 0 et 100.');
    if (v === DEFAULT_CAPACITY) delete out[key];
    else out[key] = v;
  });
  return out;
}

export const formatCapacity = (c: Capacity): string => (Object.keys(c).length ? JSON.stringify(c) : '');
