/** Nom de vue d'URL (français ou anglais) vers celui du client ; vide si inconnu. */
export function normalizeView(value: unknown): '' | 'kanban' | 'gantt' | 'network' {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'gantt') return 'gantt';
  if (v === 'kanban') return 'kanban';
  if (v === 'graphe' || v === 'network' || v === 'graph') return 'network';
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
