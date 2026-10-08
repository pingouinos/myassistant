/**
 * Synchronisation Google Tasks ↔ ACTIONS (DECISIONS.md D-023) — cœur pur,
 * sans aucun appel Apps Script, donc testable hors GAS.
 *
 * Règles :
 *   - une tâche Google ouverte et pas encore connue devient une action ;
 *     une tâche déjà terminée n'est jamais importée (pas d'historique mort) ;
 *   - le lien est porté par `sourceId` = `GTASK:<listId>:<taskId>` ;
 *   - seul l'état « terminé / pas terminé » est synchronisé. Quand les deux
 *     côtés divergent, le plus récemment modifié l'emporte (`updated` de la
 *     tâche contre `updatedAt` de l'action) : pas d'état à mémoriser entre
 *     deux passages, et rouvrir une action rouvre bien la tâche ;
 *   - une action sans lien n'est jamais poussée vers Google Tasks.
 */

export const GTASK_PREFIX = 'GTASK:';

export interface GoogleTaskLite {
  listId: string;
  listTitle: string;
  id: string;
  title: string;
  notes: string;
  /** RFC 3339 tel que renvoyé par l'API, ou vide. */
  due: string;
  completed: boolean;
  /** RFC 3339 : dernière modification côté Google. */
  updated: string;
}

export interface LinkedActionLite {
  id: string;
  sourceId: string;
  done: boolean;
  /** Dernière modification côté backlog (ISO ou Date lue dans la feuille). */
  updatedAt: string | Date;
}

export interface TasksSyncPlan {
  toCreate: GoogleTaskLite[];
  /** Actions dont l'état doit suivre Google. */
  backlogUpdates: Array<{ actionId: string; done: boolean }>;
  /** Tâches Google dont l'état doit suivre le backlog. */
  googleUpdates: Array<{ listId: string; taskId: string; done: boolean }>;
}

export function gtaskSourceId(listId: string, taskId: string): string {
  return `${GTASK_PREFIX}${listId}:${taskId}`;
}

/** `2026-08-15T00:00:00.000Z` → `2026-08-15` ; l'API Tasks ne garde que la date. */
export function gtaskDueDate(due: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(due || '') ? due.slice(0, 10) : '';
}

function timeOf(value: string | Date): number {
  const time = value instanceof Date ? value.getTime() : new Date(value || 0).getTime();
  return isNaN(time) ? 0 : time;
}

export function planTasksSync(tasks: GoogleTaskLite[], actions: LinkedActionLite[]): TasksSyncPlan {
  const bySource: Record<string, LinkedActionLite> = {};
  actions.forEach(action => {
    if (action.sourceId && action.sourceId.indexOf(GTASK_PREFIX) === 0) bySource[action.sourceId] = action;
  });

  const plan: TasksSyncPlan = { toCreate: [], backlogUpdates: [], googleUpdates: [] };
  tasks.forEach(task => {
    if (!task.title || !task.title.trim()) return;
    const action = bySource[gtaskSourceId(task.listId, task.id)];
    if (!action) {
      if (!task.completed) plan.toCreate.push(task);
      return;
    }
    if (action.done === task.completed) return;
    if (timeOf(task.updated) >= timeOf(action.updatedAt)) {
      plan.backlogUpdates.push({ actionId: action.id, done: task.completed });
    } else {
      plan.googleUpdates.push({ listId: task.listId, taskId: task.id, done: action.done });
    }
  });
  return plan;
}
