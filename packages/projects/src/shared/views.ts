/** Nom de vue d'URL (français ou anglais) vers celui du client ; vide si inconnu. */
export function normalizeView(value: unknown): '' | 'kanban' | 'gantt' | 'network' {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'gantt') return 'gantt';
  if (v === 'kanban') return 'kanban';
  if (v === 'graphe' || v === 'network' || v === 'graph') return 'network';
  return '';
}
