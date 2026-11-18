/**
 * Versions figées du planning d'un projet (D-027, reprise de planner) :
 * comme des commits, chaque version enregistre les dates et l'avancement des
 * tâches au planning, avec un nom et une version parente (un arbre). Le Gantt
 * compare ensuite le planning courant à une version : écart de fin par tâche,
 * barre grise aux dates de la version, dérive de la fin du projet.
 *
 * Stockage : onglet `Versions` du classeur projet, une ligne par tâche et par
 * version (les colonnes de version y sont répétées, pour rester lisible et
 * filtrable dans le Sheet). Cœur pur : ni Sheet ni Apps Script ici.
 */

import { Rollup, Tree, rollup } from './tree';
import { TaskPayload } from './task';

export const VERSIONS_HEADERS = [
  'versionId', 'versionName', 'parentId', 'frozenAt', 'frozenBy', 'note',
  'taskId', 'taskTitle', 'taskParent', 'start', 'end', 'progress', 'milestone',
  // Ajoutées au modèle v9 : vides dans les versions figées avant.
  'dependencies', 'order'
];

export interface VersionInfo {
  id: string;
  name: string;
  /** Version dont celle-ci descend, vide pour la première. */
  parentId: string;
  /** ISO. */
  frozenAt: string;
  frozenBy: string;
  note: string;
  taskCount: number;
}

export interface BaselineTask {
  id: string;
  title: string;
  parentId: string;
  start: string;
  end: string;
  progress: number;
  milestone: boolean;
  /** Jetons de dépendance (« T-1:SS+2 »…), comme la colonne Tasks. */
  dependencies: string[];
  /** Rang parmi les sœurs ; null dans une version figée avant le modèle v9. */
  order: number | null;
}

export interface VersionDetail {
  version: VersionInfo;
  tasks: BaselineTask[];
}

/** Prochain identifiant `V<n>` après ceux déjà utilisés. */
export function nextVersionId(existing: string[]): string {
  const max = existing.reduce((acc, id) => {
    const m = /^V(\d+)$/.exec(id || '');
    return m ? Math.max(acc, +m[1]) : acc;
  }, 0);
  return 'V' + (max + 1);
}

/**
 * Ce que montre le Gantt au moment du figeage : les tâches au planning, un
 * parent avec les dates et l'avancement cumulés de ses enfants au planning,
 * un jalon sur sa date.
 */
export function plannedSnapshot(tasks: TaskPayload[], tree: Tree, today: string): BaselineTask[] {
  return tasks.filter(t => t.inPlanning).map(t => {
    const r: Rollup = rollup(tree, t.id, today);
    const hasPlannedKids = (tree.children.get(t.id) || []).some(c => c.inPlanning);
    const milestone = !hasPlannedKids && t.milestone;
    let start = r.start;
    let end = r.end;
    if (start && !end) end = start;
    if (end && !start) start = end;
    if (milestone && end) start = end;
    return {
      id: t.id, title: t.title, parentId: t.parentId, start, end, progress: r.progress, milestone,
      dependencies: (t.dependencies || []).slice(), order: t.order
    };
  });
}

/** Lignes de l'onglet `Versions` (dans l'ordre de VERSIONS_HEADERS) pour figer `tasks` sous `version`. */
export function buildVersionRows(version: Omit<VersionInfo, 'taskCount'>, tasks: BaselineTask[]): string[][] {
  return tasks.map(t => [
    version.id, version.name, version.parentId, version.frozenAt, version.frozenBy, version.note,
    t.id, t.title, t.parentId || '', t.start || '', t.end || '', String(t.progress || 0), t.milestone ? 'yes' : '',
    (t.dependencies || []).join(', '), t.order === null || t.order === undefined ? '' : String(t.order)
  ]);
}

/** Lignes de l'onglet (sans en-têtes, colonnes dans l'ordre de VERSIONS_HEADERS) → versions dans l'ordre de figeage, et tâches par version. */
export function parseVersions(rows: unknown[][]): { versions: VersionInfo[]; tasksByVersion: Record<string, BaselineTask[]> } {
  const versions: VersionInfo[] = [];
  const tasksByVersion: Record<string, BaselineTask[]> = {};
  const byId: Record<string, VersionInfo> = {};
  const col = (name: string) => VERSIONS_HEADERS.indexOf(name);
  const cell = (row: unknown[], name: string) => String(row[col(name)] ?? '').trim();
  rows.forEach(row => {
    const id = cell(row, 'versionId');
    if (!id) return;
    if (!byId[id]) {
      byId[id] = {
        id,
        name: cell(row, 'versionName') || id,
        parentId: cell(row, 'parentId'),
        frozenAt: cell(row, 'frozenAt'),
        frozenBy: cell(row, 'frozenBy'),
        note: cell(row, 'note'),
        taskCount: 0
      };
      versions.push(byId[id]);
      tasksByVersion[id] = [];
    }
    const taskId = cell(row, 'taskId');
    if (!taskId) return;
    byId[id].taskCount++;
    tasksByVersion[id].push({
      id: taskId,
      title: cell(row, 'taskTitle'),
      parentId: cell(row, 'taskParent'),
      start: cell(row, 'start').slice(0, 10),
      end: cell(row, 'end').slice(0, 10),
      progress: Number(cell(row, 'progress')) || 0,
      milestone: cell(row, 'milestone') === 'yes',
      dependencies: cell(row, 'dependencies').split(',').map(d => d.trim()).filter(Boolean),
      order: cell(row, 'order') === '' || isNaN(Number(cell(row, 'order'))) ? null : Number(cell(row, 'order'))
    });
  });
  return { versions, tasksByVersion };
}
