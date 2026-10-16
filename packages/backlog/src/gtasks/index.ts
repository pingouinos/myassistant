/**
 * Synchronisation Google Tasks ↔ ACTIONS (DECISIONS.md D-023) — la partie
 * Apps Script : lecture des listes, application du plan calculé par
 * `planTasksSync` (plan.ts), déclencheur automatique.
 *
 * Service avancé `Tasks` (API v1, déclaré dans appsscript.json). L'API ne
 * voit que les listes de l'utilisateur qui exécute le script.
 */

import { Ids, Referentiel, Logger_, getConfig } from '@myassistant/core';
import { ActionEntity, actionsRepo, matchCode, resolveStatusCode, createNextOccurrences, currentAccount, GOOGLE_TASKS_SOURCE } from '../service';
import { readGmailLabels } from '../service/projects';
import { DEFAULT_PRIORITY } from '../service/choices';
import { GoogleTaskLite, GoogleTaskLinks, planTasksSync, gtaskSourceId, gtaskDueDate, gtaskSourceUrl } from './plan';

const TRIGGER_HANDLER = 'onSyncGoogleTasks';
const AUTO_SYNC_MINUTES = 15;

export interface TasksSyncResult {
  lists: number;
  created: number;
  closedInBacklog: number;
  reopenedInBacklog: number;
  closedInGoogle: number;
  reopenedInGoogle: number;
  /** Actions d'un ancien ACTIONS reconnues par leur « Task ID » et liées. */
  linked: number;
  /** Doublons d'une synchro précédente supprimés (status `deleted`). */
  duplicatesRemoved: number;
  /** Occurrences suivantes d'actions récurrentes terminées dans Google. */
  nextOccurrences: number;
}

function readAllTasks_(): GoogleTaskLite[] {
  const out: GoogleTaskLite[] = [];
  let listToken: string | undefined;
  do {
    const lists = Tasks.Tasklists!.list({ maxResults: 100, pageToken: listToken });
    (lists.items || []).forEach(list => {
      let taskToken: string | undefined;
      do {
        // showAssigned : sans lui, l'API omet les tâches assignées depuis un
        // espace Chat ou un document (« Assigned to me »).
        const options = { maxResults: 100, pageToken: taskToken, showCompleted: true, showHidden: true, showAssigned: true };
        const page = Tasks.Tasks!.list(list.id!, options as typeof options & Record<string, unknown>);
        (page.items || []).forEach(item => {
          if (item.deleted) return;
          out.push({
            listId: list.id!,
            listTitle: list.title || '',
            id: item.id!,
            title: item.title || '',
            notes: item.notes || '',
            due: item.due || '',
            completed: item.status === 'completed',
            updated: item.updated || '',
            // `webViewLink` et `assignmentInfo` ne sont pas encore dans les types Apps Script.
            sourceUrl: gtaskSourceUrl(item as GoogleTaskLinks)
          });
        });
        taskToken = page.nextPageToken;
      } while (taskToken);
    });
    listToken = lists.nextPageToken;
  } while (listToken);
  return out;
}

function countLists_(tasks: GoogleTaskLite[]): number {
  const seen: Record<string, boolean> = {};
  tasks.forEach(t => { seen[t.listId] = true; });
  return Object.keys(seen).length;
}

export function syncGoogleTasks(): TasksSyncResult {
  // Lecture puis écriture dans ACTIONS : verrou obligatoire (règle d'or #6),
  // un passage manuel et le déclencheur ne doivent jamais se chevaucher.
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const tasks = readAllTasks_();
    const repo = actionsRepo();
    // Les actions supprimées restent lues : leur tâche Google ne doit pas revenir.
    const everything = repo.findAll(true);
    const doneCode = resolveStatusCode('Done').toLowerCase();
    const isDone = (a: ActionEntity): boolean => (a.statusCode || '').toLowerCase() === doneCode;

    const plan = planTasksSync(tasks, everything.map(a => ({ id: a.id, sourceId: a.sourceId, done: isDone(a), updatedAt: a.updatedAt, sourceUrl: a.sourceUrl || '', legacyTaskId: a.legacyTaskId || '', deleted: a.status === 'deleted', tasksAccount: a.tasksAccount || '' })));

    // Une liste nommée comme un label Gmail (D-024) range ses tâches dans ce
    // projet ; Gmail inaccessible, on compare aux projets de PROJECTS ; sinon
    // l'action reste sans projet.
    const labels = readGmailLabels();
    const projects = Referentiel.projects();
    const projectOf = (listTitle: string): { projectCode: string; projectLabelId: string } => {
      if (labels) {
        const label = labels.find(l => l.name === listTitle.trim());
        return { projectCode: label ? label.name : '', projectLabelId: label ? label.id : '' };
      }
      const code = matchCode(listTitle, projects);
      return { projectCode: projects.some(p => p.code === code) ? code : '', projectLabelId: '' };
    };
    const owner = Session.getEffectiveUser().getEmail();
    const account = currentAccount();
    const notStarted = resolveStatusCode('Not started');

    const ids = Ids.nextBatch('ACT', plan.toCreate.length);
    repo.insertManyWithId(plan.toCreate.map((task, i): Omit<ActionEntity, 'createdAt' | 'updatedAt'> => ({
      id: ids[i],
      ...projectOf(task.listTitle),
      description: task.title.trim(),
      owner,
      dueDate: gtaskDueDate(task.due),
      statusCode: notStarted,
      priority: DEFAULT_PRIORITY,
      frequency: '',
      // Le type dit quoi faire ; la provenance est déjà portée par sourceId / sourceUrl.
      type: '',
      source: GOOGLE_TASKS_SOURCE,
      comments: task.notes,
      sourceId: gtaskSourceId(task.listId, task.id),
      sourceUrl: task.sourceUrl,
      tasksAccount: account,
      status: 'active'
    })));

    const doneStatus = resolveStatusCode('Done');
    // Un seul updateMany : état et lien d'origine d'une même action fusionnés.
    const patches: Record<string, { id: string } & Partial<ActionEntity>> = {};
    const patchOf = (id: string) => (patches[id] = patches[id] || { id });
    plan.backlogUpdates.forEach(u => { patchOf(u.actionId).statusCode = u.done ? doneStatus : notStarted; });
    plan.urlUpdates.forEach(u => { patchOf(u.actionId).sourceUrl = u.sourceUrl; });
    plan.linkUpdates.forEach(u => { const p = patchOf(u.actionId); p.sourceId = u.sourceId; p.tasksAccount = account; });
    plan.accountUpdates.forEach(id => { patchOf(id).tasksAccount = account; });
    // Suppression douce (status `deleted`) : réversible depuis la feuille.
    plan.duplicates.forEach(id => { patchOf(id).status = 'deleted'; });
    repo.updateMany(Object.keys(patches).map(id => patches[id]));
    // Terminée dans Google : une action récurrente reçoit sa prochaine occurrence, comme depuis le backlog.
    const recurring = createNextOccurrences(plan.backlogUpdates.filter(u => u.done).map(u => u.actionId));

    plan.googleUpdates.forEach(u => {
      // `completed: null` est nécessaire pour rouvrir : sans lui l'API garde la date de fin.
      const patch = (u.done ? { status: 'completed' } : { status: 'needsAction', completed: null }) as GoogleAppsScript.Tasks.Schema.Task;
      Tasks.Tasks!.patch(patch, u.listId, u.taskId);
    });

    return {
      lists: countLists_(tasks),
      created: plan.toCreate.length,
      closedInBacklog: plan.backlogUpdates.filter(u => u.done).length,
      reopenedInBacklog: plan.backlogUpdates.filter(u => !u.done).length,
      closedInGoogle: plan.googleUpdates.filter(u => u.done).length,
      reopenedInGoogle: plan.googleUpdates.filter(u => !u.done).length,
      linked: plan.linkUpdates.length,
      duplicatesRemoved: plan.duplicates.length,
      nextOccurrences: recurring.length
    };
  } finally {
    lock.releaseLock();
  }
}

/** Point d'entrée du déclencheur : une erreur est journalisée dans LOGS et envoyée par mail à l'utilisateur. */
export function syncGoogleTasksTrigger(): void {
  Logger_.runTrigger(getConfig().dataSpreadsheetId, 'backlog.syncGoogleTasks', Session.getEffectiveUser().getEmail(), () => {
    syncGoogleTasks();
  });
}

export function isAutoSyncEnabled(): boolean {
  return ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === TRIGGER_HANDLER);
}

/** Active ou coupe la synchro toutes les 15 minutes — idempotent, jamais deux déclencheurs. */
export function setAutoSync(enabled: boolean): boolean {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === TRIGGER_HANDLER)
    .forEach(t => ScriptApp.deleteTrigger(t));
  if (enabled) ScriptApp.newTrigger(TRIGGER_HANDLER).timeBased().everyMinutes(AUTO_SYNC_MINUTES).create();
  return isAutoSyncEnabled();
}
