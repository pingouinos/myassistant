/**
 * Planification des tâches liées, à la manière de MS Project en mode
 * automatique « dès que possible » (D-031) : une tâche liée démarre au plus
 * tôt que lui permettent ses liens. Quand une précédente bouge, dans un sens
 * ou dans l'autre, les suivantes sont recalées d'autant, à durée égale.
 *
 * Quatre types de lien et un décalage en jours (model/deps.ts) :
 *   fin → début (FS)   début ≥ fin de la précédente + 1 + décalage
 *                      (un jalon, sans durée, tombe le jour même de la fin)
 *   début → début (SS) début ≥ début de la précédente + décalage
 *   fin → fin (FF)     fin ≥ fin de la précédente + décalage
 *   début → fin (SF)   fin ≥ veille du début de la précédente + décalage
 *
 * Ne bougent jamais : une tâche verrouillée (elle passe en conflit à la
 * place, voir lockConflict), un parent (ses dates viennent de ses enfants),
 * une tâche sans dates. Un parent sert en revanche de précédente avec ses
 * dates cumulées : déplacer un enfant peut donc recaler les suivantes du lot.
 * Une tâche sans précédente datée garde les dates qu'on lui a données.
 *
 * Dates inclusives (une tâche du 3 au 3 dure un jour). Durées et décalages
 * se comptent en jours travaillés du projet (model/calendar.ts, D-032), comme
 * la colonne « Jours » du Gantt ; sans calendrier, en jours calendaires.
 */

import { TaskPayload } from './task';
import { Dep, formatDep, parseDeps } from './deps';
import { ALL_DAYS, WorkCalendar } from './calendar';

export interface DateChange {
  id: string;
  start: string;
  end: string;
}

type Planned = Pick<TaskPayload, 'id' | 'parentId' | 'inPlanning' | 'start' | 'end' | 'milestone' | 'dependencies' | 'locked'>;

interface Node { start: string; end: string; task: Planned; deps: Dep[] }

interface Graph {
  cal: WorkCalendar;
  byId: Map<string, Node>;
  kids: Map<string, string[]>;
  dependents: Map<string, string[]>;
}

function graph(tasks: Planned[], cal: WorkCalendar): Graph {
  const byId = new Map<string, Node>();
  tasks.filter(t => t.inPlanning).forEach(t => {
    let start = t.start || '';
    let end = t.end || '';
    if (start && !end) end = start;
    if (end && !start) start = end;
    if (t.milestone && end) start = end;
    byId.set(t.id, { start, end, task: t, deps: parseDeps(t.dependencies, t.id) });
  });
  const kids = new Map<string, string[]>();
  const dependents = new Map<string, string[]>();
  byId.forEach(({ task, deps }) => {
    if (task.parentId && byId.has(task.parentId)) kids.set(task.parentId, (kids.get(task.parentId) || []).concat(task.id));
    deps.forEach(d => {
      if (byId.has(d.id)) dependents.set(d.id, (dependents.get(d.id) || []).concat(task.id));
    });
  });
  return { cal, byId, kids, dependents };
}

/** Dates effectives : les siennes, ou l'étendue de ses enfants au planning pour un parent. */
function span(g: Graph, id: string, seen = new Set<string>()): { start: string; end: string } {
  const none = { start: '', end: '' };
  if (seen.has(id)) return none;
  seen.add(id);
  const children = g.kids.get(id);
  const node = g.byId.get(id);
  if (!children || !children.length) return node ? { start: node.start, end: node.end } : none;
  return children.reduce((acc, c) => {
    const s = span(g, c, seen);
    return {
      start: s.start && (!acc.start || s.start < acc.start) ? s.start : acc.start,
      end: s.end > acc.end ? s.end : acc.end
    };
  }, none);
}

/**
 * Début au plus tôt (numéro de jour) permis par les liens `deps` pour une
 * tâche de `len` jours après son début (0 = un seul jour), et le lien qui le
 * fixe ; null sans précédente datée.
 */
function earliest(g: Graph, deps: Dep[], len: number, selfId: string, milestone = false): { day: number; by: Dep } | null {
  let best: { day: number; by: Dep } | null = null;
  deps.forEach(d => {
    if (d.id === selfId || !g.byId.has(d.id)) return;
    const s = span(g, d.id);
    const ps = g.cal.startIdx(s.start);
    const pe = g.cal.endIdx(s.end);
    if (ps === null || pe === null) return;
    const day = d.type === 'FS' ? pe + (milestone ? 0 : 1) + d.lag
      : d.type === 'SS' ? ps + d.lag
        : d.type === 'FF' ? pe + d.lag - len
          : ps - 1 + d.lag - len;
    if (!best || day > best.day) best = { day, by: d };
  });
  return best;
}

/** Jours travaillés après le premier (0 = un seul jour). */
function lengthOf(cal: WorkCalendar, start: string, end: string): number {
  const s = cal.startIdx(start);
  const e = cal.endIdx(end);
  return s === null || e === null ? 0 : Math.max(0, e - s);
}

/**
 * Recale ce qui dépend des tâches `seedIds` ; avec `includeSeed`, la tâche
 * elle-même aussi (ses liens viennent de changer, elle vient d'être
 * déverrouillée ou déplacée). Renvoie les nouvelles dates des tâches recalées.
 */
export function cascade(tasks: Planned[], seedIds: string[], includeSeed: boolean, cal: WorkCalendar = ALL_DAYS): DateChange[] {
  const g = graph(tasks, cal);
  const parentOf = (id: string) => { const n = g.byId.get(id); return n && n.task.parentId && g.byId.has(n.task.parentId) ? n.task.parentId : ''; };

  // Tâches concernées : les suivantes, de proche en proche, y compris celles
  // qui suivent un parent dont les dates peuvent changer.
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
      if (!node || !node.start || node.task.locked || (g.kids.get(id) || []).length) return;
      const len = node.task.milestone ? 0 : lengthOf(cal, node.start, node.end);
      const e = earliest(g, node.deps, len, id, !!node.task.milestone);
      if (!e || e.day === cal.startIdx(node.start)) return;
      node.start = cal.fromIdx(e.day);
      node.end = cal.fromIdx(e.day + len);
      moved.set(id, { id, start: node.start, end: node.end });
      changed = true;
    });
    if (!changed) break;
  }
  return Array.from(moved.values());
}

/**
 * Seule la durée est saisie, sans début : la tâche commence au plus tôt que
 * permettent ses liens (`dependencies`), sinon à `fallback`, et dure `days`
 * jours calendaires, fin comprise.
 */
export function placeByDuration(
  tasks: Planned[], dependencies: string[], days: number, fallback: string, milestone = false, cal: WorkCalendar = ALL_DAYS
): { start: string; end: string } {
  const g = graph(tasks, cal);
  const len = milestone ? 0 : Math.max(1, Math.round(days)) - 1;
  const e = earliest(g, parseDeps(dependencies), len, '', milestone);
  // Sans précédente datée : `fallback` (aujourd'hui), ou le jour travaillé suivant.
  const s = e ? e.day : cal.startIdx(fallback);
  return s === null ? { start: fallback, end: '' } : { start: cal.fromIdx(s), end: cal.fromIdx(s + len) };
}

/**
 * Une tâche liée déplacée à la main (Gantt ou fiche) : MS Project poserait une
 * contrainte de date ; ici le décalage du lien qui la tient est ajusté pour
 * qu'elle reste où on l'a mise, et le décalage se voit sur le lien. Renvoie
 * les nouveaux jetons de `dependencies`, ou null s'il n'y a rien à ajuster.
 */
export function absorbMove(
  tasks: Planned[], id: string, start: string, end: string, dependencies: string[], milestone = false, cal: WorkCalendar = ALL_DAYS
): string[] | null {
  const g = graph(tasks.filter(t => t.id !== id), cal);
  const deps = parseDeps(dependencies, id);
  const s = cal.startIdx(start);
  if (s === null) return null;
  const e = earliest(g, deps, milestone ? 0 : lengthOf(cal, start, end), id, milestone);
  if (!e || e.day === s) return null;
  const delta = s - e.day;
  return deps.map(d => formatDep(d === e.by ? { ...d, lag: d.lag + delta } : d));
}

/** Vrai si relier `target` à `source` (source précède target) ferait une boucle. */
export function wouldCycle(tasks: Array<Pick<TaskPayload, 'id' | 'dependencies'>>, source: string, target: string): boolean {
  if (source === target) return true;
  const deps = new Map(tasks.map(t => [t.id, parseDeps(t.dependencies, t.id).map(d => d.id)]));
  const seen = new Set<string>();
  const stack = [source];
  while (stack.length) {
    const cur = stack.pop() as string;
    if (cur === target) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    (deps.get(cur) || []).forEach(d => stack.push(d));
  }
  return false;
}
