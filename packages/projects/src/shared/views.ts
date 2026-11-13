/** Nom de vue d'URL (français ou anglais) vers celui du client ; vide si inconnu. */
export function normalizeView(value: unknown): '' | 'kanban' | 'list' | 'gantt' | 'network' | 'dashboard' | 'timeline' | 'workload' {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'gantt') return 'gantt';
  if (v === 'kanban') return 'kanban';
  if (v === 'liste' || v === 'list') return 'list';
  if (v === 'graphe' || v === 'network' || v === 'graph') return 'network';
  if (v === 'tableau' || v === 'dashboard' || v === 'tableau-de-bord') return 'dashboard';
  if (v === 'timeline' || v === 'chronologie') return 'timeline';
  if (v === 'charge' || v === 'workload') return 'workload';
  return '';
}

const ZOOMS: Record<string, string> = {
  jour: 'day', day: 'day', semaine: 'week', week: 'week', mois: 'month', month: 'month',
  trimestre: 'quarter', quarter: 'quarter', annee: 'year', 'année': 'year', an: 'year', year: 'year'
};

/** Zoom du Gantt d'URL (`&zoom=mois`, français ou anglais) ; vide si inconnu. */
export function normalizeZoom(value: unknown): string {
  return ZOOMS[String(value || '').trim().toLowerCase()] || '';
}

/** Niveaux dépliés du Gantt d'URL (`&niveaux=2`) : 0 pour tous, null si absent ou invalide. */
export function normalizeLevel(value: unknown): number | null {
  const v = String(value === undefined || value === null ? '' : value).trim().toLowerCase();
  if (v === 'tous' || v === 'all') return 0;
  if (!/^\d+$/.test(v)) return null;
  return Math.min(Number(v), 6);
}

const COLORS: Record<string, string> = {
  lot: 'lot', tag: 'tag', tags: 'tag', porteur: 'owner', owner: 'owner', statut: 'state', state: 'state', status: 'state',
  criticite: 'priority', 'criticité': 'priority', priorite: 'priority', 'priorité': 'priority', priority: 'priority'
};

/** Couleur des barres du Gantt d'URL (`&couleur=tag`, français ou anglais) ; vide si inconnue. */
export function normalizeColorBy(value: unknown): string {
  return COLORS[String(value || '').trim().toLowerCase()] || '';
}

/** Bascule d'URL (`&critique=1`, `&grille=non`…) : null si absente ou illisible. */
export function normalizeFlag(value: unknown): boolean | null {
  const v = String(value === undefined || value === null ? '' : value).trim().toLowerCase();
  if (v === '1' || v === 'true' || v === 'oui' || v === 'yes') return true;
  if (v === '0' || v === 'false' || v === 'non' || v === 'no') return false;
  return null;
}

/** Ligne de recherche avancée telle que le client la manipule. */
export interface QueryRow {
  join: 'and' | 'or';
  field: string;
  op: string;
  value: string | string[];
  value2: string;
}

const MAX_ROWS = 20;
const MAX_TEXT = 500;

function shortText(v: unknown): string | null {
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return typeof v === 'string' ? v.slice(0, MAX_TEXT) : null;
}

/**
 * Recherche avancée d'URL (`&filtres=`, lien « Partager ») : un tableau JSON de lignes
 * `[liaison, champ, opérateur, valeur, valeur2]`. Seule la forme est vérifiée ici ; le
 * client remet chaque ligne d'aplomb sur les champs du projet. Illisible : aucune ligne.
 */
export function parseQueryRows(value: unknown): QueryRow[] {
  let raw: unknown;
  try {
    raw = JSON.parse(String(value || '[]'));
  } catch (e) {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const rows: QueryRow[] = [];
  raw.slice(0, MAX_ROWS).forEach(r => {
    if (!Array.isArray(r)) return;
    const [join, field, op, v, v2] = r;
    if (typeof field !== 'string' || !/^(cf:)?[\w.-]{1,60}$/.test(field)) return;
    if (typeof op !== 'string' || !/^\w{1,20}$/.test(op)) return;
    const val = Array.isArray(v)
      ? v.slice(0, 50).map(shortText).filter((x): x is string => x !== null)
      : shortText(v === undefined || v === null ? '' : v);
    if (val === null) return;
    rows.push({ join: join === 'or' ? 'or' : 'and', field, op, value: val, value2: shortText(v2) || '' });
  });
  return rows;
}
