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
 *     deux passages, et rouvrir une action rouvre bien la tâche
 *     (un changement de statut fait dans le backlog est aussi envoyé tout de
 *     suite à la tâche liée, voir `pushDoneStateToGoogle` ; la synchro rattrape
 *     un envoi refusé) ;
 *   - une action sans lien n'est jamais poussée vers Google Tasks ;
 *   - traçabilité : l'action garde dans `sourceUrl` le lien d'origine de la
 *     tâche (le mail d'où elle a été créée, sinon le document ou l'espace
 *     Chat qui l'a assignée, sinon la tâche elle-même), complété au passage
 *     suivant pour les actions déjà liées ;
 *   - l'action garde dans `tasksAccount` le compte Google dont vient la
 *     tâche (plusieurs personnes peuvent modifier un même projet) ; seul ce
 *     compte peut modifier la tâche, une action liée avant cette colonne la
 *     reçoit au passage suivant ;
 *   - une action d'un ancien ACTIONS tenu à la main porte l'ID de sa tâche
 *     dans « Task ID » (`legacyTaskId`) : elle est reconnue et liée (son
 *     `sourceId` est posé) au lieu d'être recréée. Si une synchro antérieure
 *     l'avait déjà dupliquée, le doublon qu'elle avait créé est supprimé.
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
  /** Lien d'origine (voir `gtaskSourceUrl`), ou vide. */
  sourceUrl: string;
}

/** Les champs d'une tâche de l'API dont on tire le lien d'origine. */
export interface GoogleTaskLinks {
  links?: Array<{ type?: string; link?: string }>;
  assignmentInfo?: { linkToTask?: string };
  webViewLink?: string;
}

/** Le mail d'origine d'abord, puis le document ou l'espace Chat qui a assigné la tâche, puis la tâche dans Google Tasks. */
export function gtaskSourceUrl(task: GoogleTaskLinks): string {
  const email = (task.links || []).find(l => l.type === 'email' && l.link);
  if (email) return email.link!;
  const assigned = task.assignmentInfo && task.assignmentInfo.linkToTask;
  return assigned || task.webViewLink || '';
}

export interface LinkedActionLite {
  id: string;
  sourceId: string;
  done: boolean;
  /** Dernière modification côté backlog (ISO ou Date lue dans la feuille). */
  updatedAt: string | Date;
  sourceUrl: string;
  /** « Task ID » d'un ancien ACTIONS tenu à la main, ou vide. */
  legacyTaskId?: string;
  /** Action supprimée dans le backlog : sa tâche Google n'est plus synchronisée ni réimportée. */
  deleted?: boolean;
  /** Compte Google dont vient la tâche liée ; vide pour une action liée avant que ce compte soit noté. */
  tasksAccount?: string;
}

export interface TasksSyncPlan {
  toCreate: GoogleTaskLite[];
  /** Actions dont l'état doit suivre Google. */
  backlogUpdates: Array<{ actionId: string; done: boolean }>;
  /** Tâches Google dont l'état doit suivre le backlog. */
  googleUpdates: Array<{ listId: string; taskId: string; done: boolean }>;
  /** Actions liées dont le lien d'origine manque ou a changé. */
  urlUpdates: Array<{ actionId: string; sourceUrl: string }>;
  /** Actions reconnues par leur ancien « Task ID », à lier par `sourceId`. */
  linkUpdates: Array<{ actionId: string; sourceId: string }>;
  /** Doublons créés par une synchro qui n'avait pas reconnu l'ancien « Task ID ». */
  duplicates: string[];
  /** Actions liées à une tâche de ce compte dont le compte n'est pas encore noté. */
  accountUpdates: string[];
}

export function gtaskSourceId(listId: string, taskId: string): string {
  return `${GTASK_PREFIX}${listId}:${taskId}`;
}

/** `2026-08-15T00:00:00.000Z` → `2026-08-15` ; l'API Tasks ne garde que la date. */
export function gtaskDueDate(due: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(due || '') ? due.slice(0, 10) : '';
}

/**
 * La tâche liée appartient-elle au compte qui exécute ? Seul ce compte peut la
 * modifier dans Google Tasks. Sans compte noté (action liée avant cette
 * colonne), la tâche est celle du compte qui synchronise.
 */
export function ownsLinkedTask(tasksAccount: string | undefined, currentAccount: string): boolean {
  const owner = String(tasksAccount || '').trim().toLowerCase();
  return !owner || owner === String(currentAccount || '').trim().toLowerCase();
}

function timeOf(value: string | Date): number {
  const time = value instanceof Date ? value.getTime() : new Date(value || 0).getTime();
  return isNaN(time) ? 0 : time;
}

/** Dernier segment d'un ancien « Task ID » (l'ID seul, ou précédé d'une liste ou d'une URL). */
function legacyKey(value: string | undefined): string {
  const raw = String(value || '').trim();
  return raw.split(/[:/=]/).pop() || '';
}

export function planTasksSync(tasks: GoogleTaskLite[], actions: LinkedActionLite[]): TasksSyncPlan {
  const bySource: Record<string, LinkedActionLite> = {};
  const byLegacy: Record<string, LinkedActionLite> = {};
  const removed: Record<string, boolean> = {};
  actions.forEach(action => {
    if (action.deleted) {
      if (action.sourceId) removed[action.sourceId] = true;
      return;
    }
    if (action.sourceId && action.sourceId.indexOf(GTASK_PREFIX) === 0) bySource[action.sourceId] = action;
    const key = legacyKey(action.legacyTaskId);
    if (key && !byLegacy[key]) byLegacy[key] = action;
  });

  const plan: TasksSyncPlan = { toCreate: [], backlogUpdates: [], googleUpdates: [], urlUpdates: [], linkUpdates: [], duplicates: [], accountUpdates: [] };
  tasks.forEach(task => {
    if (!task.title || !task.title.trim()) return;
    const sourceId = gtaskSourceId(task.listId, task.id);
    const linked = bySource[sourceId];
    const legacy = byLegacy[task.id];
    let action = linked;
    if (legacy && legacy !== linked) {
      if (linked) plan.duplicates.push(linked.id);
      plan.linkUpdates.push({ actionId: legacy.id, sourceId });
      action = legacy;
    }
    if (!action) {
      if (!task.completed && !removed[sourceId]) plan.toCreate.push(task);
      return;
    }
    if (!String(action.tasksAccount || '').trim()) plan.accountUpdates.push(action.id);
    if (task.sourceUrl && task.sourceUrl !== action.sourceUrl) plan.urlUpdates.push({ actionId: action.id, sourceUrl: task.sourceUrl });
    if (action.done === task.completed) return;
    if (timeOf(task.updated) >= timeOf(action.updatedAt)) {
      plan.backlogUpdates.push({ actionId: action.id, done: task.completed });
    } else {
      plan.googleUpdates.push({ listId: task.listId, taskId: task.id, done: action.done });
    }
  });
  return plan;
}
