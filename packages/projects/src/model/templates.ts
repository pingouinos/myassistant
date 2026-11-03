/**
 * Tâches modèles (DECISIONS.md D-034, tranche 3) — cœur pur. Un modèle est une
 * branche de l'onglet Tasks marquée `template` : cachée du Kanban, du Gantt,
 * des versions et de Google Tasks. « Enregistrer comme modèle » copie une
 * branche du projet en modèle ; « Depuis un modèle » copie un modèle dans le
 * projet, sous le parent choisi, ses dates décalées en jours travaillés pour
 * que la branche commence le jour choisi.
 */

import { TaskEntity } from './task';
import { MAX_DEPTH } from './tree';
import { formatDep, parseDeps } from './deps';
import { WorkCalendar } from './calendar';
import { isOccurrenceMark } from './recurrence';

export type NewTaskRow = Omit<TaskEntity, 'createdAt' | 'updatedAt'>;

/**
 * La tâche puis ses descendants, parent avant enfant, dans l'ordre des
 * frères. Les supprimées sont écartées, comme les occurrences d'une série :
 * la copie ne reprend pas la récurrence.
 */
export function branchOf(rows: TaskEntity[], rootId: string): TaskEntity[] {
  const live = rows.filter(r => r.status !== 'deleted');
  const root = live.find(r => r.id === rootId);
  if (!root) return [];
  const out: TaskEntity[] = [];
  const walk = (t: TaskEntity) => {
    out.push(t);
    live.filter(k => k.parentId === t.id && !isOccurrenceMark(k.recurrence))
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
      .forEach(walk);
  };
  walk(root);
  return out;
}

/** Nombre de niveaux de la branche (1 = la tâche seule). */
export function branchHeight(branch: TaskEntity[]): number {
  if (!branch.length) return 0;
  const depth: Record<string, number> = { [branch[0].id]: 1 };
  branch.slice(1).forEach(t => { depth[t.id] = (depth[t.parentId] || 1) + 1; });
  return Math.max(...branch.map(t => depth[t.id]));
}

/** Premier jour daté de la branche (début ou échéance), '' si rien n'est daté. */
export function branchStart(branch: TaskEntity[]): string {
  const days = branch.map(t => t.start || t.due || '').filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return days[0] || '';
}

/** Une branche qui arrive sous `parentDepth` (0 = racine) tient-elle dans les `MAX_DEPTH` niveaux ? */
export function fitsUnder(branch: TaskEntity[], parentDepth: number): boolean {
  return parentDepth + branchHeight(branch) <= MAX_DEPTH;
}

export interface CopyOptions {
  /** Parent de la copie ('' = racine). */
  parentId: string;
  /** La copie est un modèle (enregistrer) ou une vraie tâche (créer depuis un modèle). */
  template: boolean;
  /** Rang de la copie parmi ses nouveaux frères. */
  order: number;
  by: string;
  newId: () => string;
  /** Premier jour voulu pour la copie ; vide = dates inchangées. */
  start?: string;
  cal: WorkCalendar;
}

/**
 * Sous-tâches d'un modèle copiées sous une carte existante (« Appliquer un
 * modèle ») : la copie de la branche sans sa racine, ses enfants directs
 * rattachés à `opts.parentId` et rangés à partir de `opts.order`. Les dates
 * suivent le même décalage que la branche entière.
 */
export function copyChildren(branch: TaskEntity[], opts: CopyOptions): NewTaskRow[] {
  const copy = copyBranch(branch, opts);
  if (copy.length < 2) return [];
  const rootId = copy[0].id;
  let rank = opts.order;
  return copy.slice(1).map(t => (t.parentId === rootId ? { ...t, parentId: opts.parentId, order: rank++ } : t));
}

/** Hauteur des sous-tâches d'une branche, sans sa racine (0 = aucune). */
export function childrenHeight(branch: TaskEntity[]): number {
  return Math.max(0, branchHeight(branch) - 1);
}

/**
 * Copie d'une branche : nouveaux IDs, liens remappés (ceux qui sortent de la
 * branche sont abandonnés), état remis à « Not started », sans lien Google ni
 * récurrence. Porteurs, tags, priorité, nature, description, liens, champs
 * personnalisés (valeurs et champs affichés) et « Au planning » sont repris.
 */
export function copyBranch(branch: TaskEntity[], opts: CopyOptions): NewTaskRow[] {
  if (!branch.length) return [];
  const ids: Record<string, string> = {};
  branch.forEach(t => { ids[t.id] = opts.newId(); });
  const anchor = branchStart(branch);
  const cal = opts.cal;
  const delta = opts.start && anchor ? (cal.startIdx(opts.start) as number) - (cal.startIdx(anchor) as number) : 0;
  const asStart = (d: string) => (d && delta ? cal.fromIdx((cal.startIdx(d) as number) + delta) : d || '');
  const asEnd = (d: string) => (d && delta ? cal.fromIdx((cal.endIdx(d) as number) + delta) : d || '');
  return branch.map((t, i) => ({
    id: ids[t.id],
    parentId: i === 0 ? opts.parentId : ids[t.parentId],
    title: t.title,
    description: t.description || '',
    state: 'Not started',
    priority: t.priority,
    owner: t.owner,
    ownerPeople: t.ownerPeople,
    tags: (t.tags || []).slice(),
    inPlanning: !!t.inPlanning,
    start: asStart(t.start),
    end: asEnd(t.end),
    due: asEnd(t.due),
    progress: null,
    order: i === 0 ? opts.order : t.order,
    dependencies: parseDeps(t.dependencies).filter(d => ids[d.id]).map(d => formatDep({ ...d, id: ids[d.id] })),
    milestone: !!t.milestone,
    locked: t.locked || '',
    type: t.type || '',
    frequency: '',
    recurrence: null,
    source: '',
    sourceId: '',
    sourceUrl: '',
    tasksAccount: '',
    links: t.links || '',
    customFields: t.customFields ? { ...t.customFields } : null,
    activeFields: (t.activeFields || []).slice(),
    watchers: t.watchers ? t.watchers.slice() : null,
    template: opts.template,
    createdBy: opts.by,
    updatedBy: opts.by,
    status: 'active'
  }));
}
