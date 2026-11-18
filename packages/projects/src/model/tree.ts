/**
 * Arbre des tâches d'un projet (DECISIONS.md D-030) : backlog et planning ne
 * font qu'une liste, le Kanban, la Table et le Gantt en sont des vues.
 * Fonctions pures, sans appel Apps Script, pour être testées hors ligne.
 */

/**
 * Six niveaux au plus (lot › tâche › sous-tâche › action, plus deux de marge) :
 * au-delà, le Kanban et la grille du Gantt deviennent illisibles, et une liste
 * de contrôle ou un projet séparé conviennent mieux.
 */
export const MAX_DEPTH = 6;

export interface TaskNode {
  id: string;
  /** Vide pour une tâche racine. */
  parentId: string;
  title: string;
  done: boolean;
  /** Case « Au planning » : la tâche apparaît dans le Gantt. */
  inPlanning: boolean;
  /** Dates ISO `YYYY-MM-DD`, vides si non planifiée. */
  start: string;
  end: string;
  /** 0 à 100, saisi sur une feuille ; ignoré pour un parent (calculé). */
  progress: number;
}

export type TaskOrigin = 'gantt' | 'kanban' | 'gtasks';

export interface Tree {
  byId: Map<string, TaskNode>;
  /** Parent retenu (vide si racine), après correction des parents absents ou en boucle. */
  parent: Map<string, string>;
  children: Map<string, TaskNode[]>;
  roots: TaskNode[];
}

/**
 * Construit l'arbre. Une tâche dont le parent n'existe pas, ou qui ferait une
 * boucle, est remontée à la racine : une ligne abîmée dans le Sheet ne doit
 * pas faire disparaître la tâche.
 */
export function buildTree(tasks: TaskNode[]): Tree {
  const byId = new Map<string, TaskNode>();
  for (const t of tasks) byId.set(t.id, t);

  const parentOf = (t: TaskNode): string => {
    if (!t.parentId || !byId.has(t.parentId)) return '';
    const seen = new Set<string>([t.id]);
    let cur = t.parentId;
    while (cur) {
      if (seen.has(cur)) return '';
      seen.add(cur);
      const p = byId.get(cur);
      cur = p && p.parentId && byId.has(p.parentId) ? p.parentId : '';
    }
    return t.parentId;
  };

  const parent = new Map<string, string>();
  const children = new Map<string, TaskNode[]>();
  const roots: TaskNode[] = [];
  for (const t of tasks) {
    const p = parentOf(t);
    parent.set(t.id, p);
    if (!p) roots.push(t);
    else {
      const list = children.get(p) || [];
      list.push(t);
      children.set(p, list);
    }
  }
  return { byId, parent, children, roots };
}

function parentIn(tree: Tree, id: string): TaskNode | undefined {
  const p = tree.parent.get(id);
  return p ? tree.byId.get(p) : undefined;
}

/** Ancêtres, du parent direct à la racine. */
export function ancestors(tree: Tree, id: string): TaskNode[] {
  const out: TaskNode[] = [];
  let p = parentIn(tree, id);
  while (p) {
    out.push(p);
    p = parentIn(tree, p.id);
  }
  return out;
}

export function descendants(tree: Tree, id: string): TaskNode[] {
  const out: TaskNode[] = [];
  const walk = (pid: string) => {
    for (const c of tree.children.get(pid) || []) {
      out.push(c);
      walk(c.id);
    }
  };
  walk(id);
  return out;
}

/** Niveau de la tâche : 1 pour une racine. */
export function depthOf(tree: Tree, id: string): number {
  return ancestors(tree, id).length + 1;
}

/** Nombre de niveaux de la branche : 1 pour une feuille. */
export function heightOf(tree: Tree, id: string): number {
  const kids = tree.children.get(id) || [];
  return 1 + kids.reduce((m, c) => Math.max(m, heightOf(tree, c.id)), 0);
}

/** Chemin affiché sur une carte du Kanban : « Lot 2 › Recette ». */
export function breadcrumb(tree: Tree, id: string): string {
  return ancestors(tree, id).reverse().map(a => a.title).join(' › ');
}

export type MoveCheck = { ok: true } | { ok: false; reason: 'self' | 'descendant' | 'depth' | 'unknown' };

/** Peut-on rattacher `id` (et toute sa branche) sous `newParentId` ('' = racine) ? */
export function canMove(tree: Tree, id: string, newParentId: string): MoveCheck {
  if (!tree.byId.has(id)) return { ok: false, reason: 'unknown' };
  if (!newParentId) return heightOf(tree, id) <= MAX_DEPTH ? { ok: true } : { ok: false, reason: 'depth' };
  if (!tree.byId.has(newParentId)) return { ok: false, reason: 'unknown' };
  if (newParentId === id) return { ok: false, reason: 'self' };
  if (descendants(tree, id).some(d => d.id === newParentId)) return { ok: false, reason: 'descendant' };
  return depthOf(tree, newParentId) + heightOf(tree, id) <= MAX_DEPTH ? { ok: true } : { ok: false, reason: 'depth' };
}

/**
 * Valeur par défaut de « Au planning » pour une nouvelle tâche : une sous-tâche
 * hérite de son parent ; sinon cochée si créée dans le Gantt, décochée si créée
 * dans le Kanban ou importée de Google Tasks.
 */
export function defaultInPlanning(origin: TaskOrigin, parent?: TaskNode): boolean {
  if (parent) return parent.inPlanning;
  return origin === 'gantt';
}

export interface PlanningChange {
  id: string;
  inPlanning: boolean;
}

/**
 * Changements qu'entraîne la case « Au planning » d'une tâche. Cocher coche
 * les ancêtres (le Gantt a besoin de la branche entière) ; décocher décoche les
 * descendants — l'interface demande confirmation quand la liste dépasse la tâche.
 */
export function planningChanges(tree: Tree, id: string, value: boolean): PlanningChange[] {
  const t = tree.byId.get(id);
  if (!t) return [];
  const related = value ? ancestors(tree, id) : descendants(tree, id);
  return [t, ...related].filter(n => n.inPlanning !== value).map(n => ({ id: n.id, inPlanning: value }));
}

/** Une tâche reçoit des sous-tâches : elle passe au planning si l'enfant y est. */
export function onChildAdded(tree: Tree, parentId: string, child: TaskNode): PlanningChange[] {
  return child.inPlanning ? planningChanges(tree, parentId, true) : [];
}

export interface Rollup {
  start: string;
  end: string;
  progress: number;
  /** Enfants (tous niveaux) hors planning et non terminés. */
  openOutside: number;
  /** Parmi eux, ceux dont l'échéance est passée. */
  lateOutside: number;
}

function days(from: string, to: string): number {
  const a = Date.parse(from + 'T00:00:00Z');
  const b = Date.parse(to + 'T00:00:00Z');
  return isNaN(a) || isNaN(b) ? 0 : Math.max(1, Math.round((b - a) / 86400000) + 1);
}

/**
 * Dates et avancement d'une tâche pour le Gantt. Une feuille garde les siens ;
 * un parent les tient de ses enfants au planning seulement (avancement pondéré
 * par la durée). Les enfants hors planning ne bougent pas la barre : ils sont
 * comptés, et ceux en retard le sont à part pour marquer le lot.
 */
export function rollup(tree: Tree, id: string, today: string): Rollup {
  const t = tree.byId.get(id);
  if (!t) return { start: '', end: '', progress: 0, openOutside: 0, lateOutside: 0 };

  let openOutside = 0;
  let lateOutside = 0;
  for (const d of descendants(tree, id)) {
    if (d.inPlanning || d.done) continue;
    openOutside++;
    if (d.end && d.end < today) lateOutside++;
  }

  const planned = (tree.children.get(id) || []).filter(c => c.inPlanning);
  if (!planned.length) {
    return { start: t.start, end: t.end, progress: t.done ? 100 : clamp(t.progress), openOutside, lateOutside };
  }

  let start = '';
  let end = '';
  let weight = 0;
  let weighted = 0;
  for (const c of planned) {
    const r = rollup(tree, c.id, today);
    if (r.start && (!start || r.start < start)) start = r.start;
    if (r.end && (!end || r.end > end)) end = r.end;
    const w = r.start && r.end ? days(r.start, r.end) : 1;
    weight += w;
    weighted += w * r.progress;
  }
  return { start, end, progress: weight ? Math.round(weighted / weight) : 0, openOutside, lateOutside };
}

function clamp(n: number): number {
  return Math.min(100, Math.max(0, Math.round(Number(n) || 0)));
}

/** Tous les enfants directs sont terminés : l'app propose de terminer le parent. */
export function suggestClose(tree: Tree, id: string): boolean {
  const t = tree.byId.get(id);
  const kids = tree.children.get(id) || [];
  return !!t && !t.done && kids.length > 0 && kids.every(k => k.done);
}
