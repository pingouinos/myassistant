/**
 * « Annuler » (Ctrl+Z) côté serveur, voir model/undo.ts. Les écritures
 * annulables passent par `tracked` : relues avant et après sous le verrou du
 * projet, elles renvoient ce qu'elles ont changé. `undo` le remet, sauf si une
 * des tâches a été modifiée depuis. Seule la page qui a fait l'écriture garde
 * l'étape : rien n'est stocké dans le classeur.
 */

import { TASKS_SCHEMA, TaskEntity, TaskInput, isDone, toPayload, trackedChanges, TaskPayload } from '../model/task';
import { UndoConflict, UndoItem, undoConflicts, undoItems, undoPatch } from '../model/undo';
import { BulkChange, Space, editable, inTemplates, logChanges, moveTask, setInPlanning, tasksRepo, updateTask, updateTasks } from './tasks';
import { withLock } from './sheets';
import { me } from './workspace';
import { pushLinkedDone } from './linked-tasks';

/** Garde-fou : une étape plus grande vient d'une erreur, pas d'un geste. */
const UNDO_MAX = 2000;

/** Les écritures annulables, avec la place de l'argument « espace » dans leurs arguments. */
const TRACKED: Record<string, { space: number; call: (args: unknown[]) => unknown }> = {
  updateTask: { space: 3, call: a => updateTask(a[0], String(a[1]), (a[2] || {}) as TaskInput, a[3] as Space) },
  updateTasks: { space: 2, call: a => updateTasks(a[0], a[1] as BulkChange[], a[2] as Space) },
  moveTask: { space: 4, call: a => moveTask(a[0], String(a[1]), String(a[2] || ''), a[3] as number | null, a[4] as Space) },
  setInPlanning: { space: 3, call: a => setInPlanning(a[0], String(a[1]), !!a[2], a[3] as Space) }
};

export interface Tracked {
  /** Ce que l'écriture renvoie d'ordinaire. */
  result: unknown;
  /** De quoi l'annuler ; vide si elle n'a rien changé. */
  undo: UndoItem[];
}

/** Fait l'écriture `name` (une de TRACKED) et renvoie, en plus de son résultat, de quoi l'annuler. */
export function tracked(name: string, args: unknown[]): Tracked {
  const op = TRACKED[String(name)];
  if (!op) throw new Error('Action inconnue : ' + name);
  const list = Array.isArray(args) ? args : [];
  const { workbookId } = editable(list[0]);
  const repo = tasksRepo(workbookId, inTemplates(list[op.space]));
  return withLock(workbookId, () => {
    const before = repo.findAll(true);
    const result = op.call(list);
    return { result, undo: undoItems(before, repo.findAll(true)) };
  });
}

export interface UndoResult {
  /** Faux : rien n'a été écrit, à cause des conflits. */
  done: boolean;
  conflicts: UndoConflict[];
  /** Nouvelle date de modification de chaque tâche remise. */
  written: Record<string, string>;
  /** Les tâches remises, telles qu'elles sont maintenant (les retirées n'y sont pas). */
  tasks: TaskPayload[];
}

/**
 * Remet les tâches d'une étape, d'un seul coup ou pas du tout : si l'une a
 * été modifiée depuis, rien n'est écrit et les conflits sont renvoyés. Comme
 * une modification, l'annulation s'inscrit dans l'Activité et coche ou
 * décoche la tâche Google liée.
 */
export function undo(code: unknown, items: UndoItem[], space?: Space): UndoResult {
  const list = (Array.isArray(items) ? items : []).filter(i => i && i.id);
  if (list.length > UNDO_MAX) throw new Error('Étape trop grande pour être annulée.');
  const { workbookId } = editable(code);
  const columns = Object.keys(TASKS_SCHEMA);
  return withLock(workbookId, (): UndoResult => {
    const repo = tasksRepo(workbookId, inTemplates(space));
    const current = repo.findAll(true);
    const conflicts = undoConflicts(current, list);
    if (conflicts.length) return { done: false, conflicts, written: {}, tasks: [] };
    const byId = new Map(current.map(t => [t.id, t] as [string, TaskEntity]));
    const by = me();
    const patches = list.map(i => ({ id: i.id, ...undoPatch(i, columns), updatedBy: by }));
    const updated = repo.updateMany(patches);
    const log: Array<{ taskId: string; change: ReturnType<typeof trackedChanges>[number] }> = [];
    updated.forEach((u, n) => {
      const was = byId.get(u.id) as TaskEntity;
      const patch = patches[n] as Partial<TaskEntity>;
      // Une tâche retirée (créée par l'écriture) n'a pas d'historique à compléter.
      if (u.status !== 'deleted') trackedChanges(was, patch).forEach(change => log.push({ taskId: u.id, change }));
      if (u.status !== 'deleted' && isDone(u.state) !== isDone(was.state)) pushLinkedDone(u, isDone(u.state));
    });
    logChanges(workbookId, log);
    const written: Record<string, string> = {};
    updated.forEach(u => { written[u.id] = String(u.updatedAt); });
    return { done: true, conflicts: [], written, tasks: updated.filter(u => u.status !== 'deleted').map(toPayload) };
  });
}
