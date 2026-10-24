/**
 * Report automatique des tâches dépendantes (repris du moteur de planner,
 * packages/planner/src/scheduling) : quand une tâche au planning finit plus
 * tard, celles qui en dépendent (fin → début, directement ou non) sont
 * reportées d'autant, à durée égale. Rien n'est jamais avancé tout seul.
 *
 * Ne bougent jamais : une tâche verrouillée (elle passe en conflit à la
 * place, voir lockConflict), un parent (ses dates viennent de ses enfants),
 * une tâche sans dates. Un parent sert en revanche de prédécesseur avec sa
 * fin cumulée : déplacer un enfant peut donc reporter les suivantes du lot.
 *
 * Dates inclusives (une tâche du 3 au 3 dure un jour) : une suivante peut
 * commencer le lendemain de la fin de sa précédente. Jours calendaires,
 * comme la colonne « Jours » du Gantt.
 */

import { TaskPayload } from './task';

export interface DateChange {
  id: string;
  start: string;
  end: string;
}

const DAY_MS = 86400000;

function dayNum(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
}

function addDays(iso: string, n: number): string {
  const d = dayNum(iso);
  return d === null ? '' : new Date((d + n) * DAY_MS).toISOString().slice(0, 10);
}

type Planned = Pick<TaskPayload, 'id' | 'parentId' | 'inPlanning' | 'start' | 'end' | 'milestone' | 'dependencies' | 'locked'>;

interface Graph {
  byId: Map<string, { start: string; end: string; task: Planned }>;
  kids: Map<string, string[]>;
  dependents: Map<string, string[]>;
}

function graph(tasks: Planned[]): Graph {
  const byId = new Map<string, { start: string; end: string; task: Planned }>();
  tasks.filter(t => t.inPlanning).forEach(t => {
    let start = t.start || '';
    let end = t.end || '';
    if (start && !end) end = start;
    if (end && !start) start = end;
    if (t.milestone && end) start = end;
    byId.set(t.id, { start, end, task: t });
  });
  const kids = new Map<string, string[]>();
  const dependents = new Map<string, string[]>();
  byId.forEach(({ task }) => {
    if (task.parentId && byId.has(task.parentId)) kids.set(task.parentId, (kids.get(task.parentId) || []).concat(task.id));
    (task.dependencies || []).forEach(dep => {
      if (byId.has(dep) && dep !== task.id) dependents.set(dep, (dependents.get(dep) || []).concat(task.id));
    });
  });
  return { byId, kids, dependents };
}

/** Fin effective : la sienne, ou la plus tardive de ses enfants au planning pour un parent. */
function effectiveEnd(g: Graph, id: string, seen = new Set<string>()): string {
  if (seen.has(id)) return '';
  seen.add(id);
  const children = g.kids.get(id);
  if (!children || !children.length) return (g.byId.get(id) || { end: '' }).end;
  return children.reduce((m, c) => { const e = effectiveEnd(g, c, seen); return e > m ? e : m; }, '');
}

/** Fin la plus tardive des prédécesseurs, '' s'il n'y en a pas de daté. */
function latestPredecessorEnd(g: Graph, id: string): string {
  const node = g.byId.get(id);
  if (!node) return '';
  return (node.task.dependencies || []).filter(d => g.byId.has(d) && d !== id)
    .reduce((m, d) => { const e = effectiveEnd(g, d); return e > m ? e : m; }, '');
}

/**
 * Reporte ce qui dépend des tâches `seedIds` ; avec `includeSeed`, la tâche
 * elle-même aussi (un lien vient d'être ajouté, ou elle vient d'être
 * déverrouillée). Renvoie les nouvelles dates des tâches reportées.
 */
export function cascade(tasks: Planned[], seedIds: string[], includeSeed: boolean): DateChange[] {
  const g = graph(tasks);
  const parentOf = (id: string) => { const n = g.byId.get(id); return n && n.task.parentId && g.byId.has(n.task.parentId) ? n.task.parentId : ''; };

  // Tâches concernées : les suivantes, de proche en proche, y compris celles
  // qui suivent un parent dont la fin peut changer.
  const affected = new Set<string>();
  const queue: string[] = [];
  const reach = (id: string) => {
    for (let p: string = id; p; p = parentOf(p)) (g.dependents.get(p) || []).forEach(d => queue.push(d));
  };
  seedIds.forEach(id => { if (includeSeed) queue.push(id); else reach(id); });
  while (queue.length) {
    const id = queue.shift() as string;
    if (affected.has(id)) continue;
    affected.add(id);
    reach(id);
    (g.kids.get(id) || []).forEach(k => queue.push(k));
  }

  const moved = new Map<string, DateChange>();
  // Relâchement jusqu'à stabilité : le graphe est sans cycle (contrôlé à l'ajout d'un lien), un tour par niveau suffit.
  for (let pass = 0; pass <= affected.size; pass++) {
    let changed = false;
    affected.forEach(id => {
      const node = g.byId.get(id);
      // `locked` est le verrou effectif (toPayload) : un jalon l'est par défaut.
      if (!node || !node.start || node.task.locked || (g.kids.get(id) || []).length) return;
      const maxEnd = latestPredecessorEnd(g, id);
      if (!maxEnd || maxEnd < node.start) return;
      const length = (dayNum(node.end) as number) - (dayNum(node.start) as number);
      node.start = addDays(maxEnd, 1);
      node.end = addDays(node.start, length);
      moved.set(id, { id, start: node.start, end: node.end });
      changed = true;
    });
    if (!changed) break;
  }
  return Array.from(moved.values());
}

/**
 * Seule la durée est saisie, sans début : la tâche commence le lendemain de
 * la fin la plus tardive de ses prédécesseurs datés (`dependencies`), sinon à
 * `fallback`, et dure `days` jours calendaires, fin comprise.
 */
export function placeByDuration(tasks: Planned[], dependencies: string[], days: number, fallback: string): { start: string; end: string } {
  const g = graph(tasks);
  const maxEnd = dependencies.filter(d => g.byId.has(d))
    .reduce((m, d) => { const e = effectiveEnd(g, d); return e > m ? e : m; }, '');
  const start = maxEnd ? addDays(maxEnd, 1) : fallback;
  return { start, end: addDays(start, Math.max(1, Math.round(days)) - 1) };
}
