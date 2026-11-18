/**
 * Accès au service avancé `Tasks` (API v1, déclaré dans appsscript.json).
 * L'app s'exécute en tant qu'utilisateur : l'API ne voit que les listes de la
 * personne connectée (ou du propriétaire du déclencheur).
 */

import { GoogleTaskLinks, GoogleTaskLite, gtaskDue, gtaskSourceUrl } from '../model/gtasks';

/** Compte dont l'API Tasks voit les listes. */
export function tasksAccount(): string {
  const user = Session.getEffectiveUser() || Session.getActiveUser();
  return String(user.getEmail() || '').trim().toLowerCase();
}

export function readTaskLists(): Array<{ id: string; title: string }> {
  const out: Array<{ id: string; title: string }> = [];
  let token: string | undefined;
  do {
    const page = Tasks.Tasklists!.list({ maxResults: 100, pageToken: token });
    (page.items || []).forEach(l => out.push({ id: l.id!, title: l.title || '' }));
    token = page.nextPageToken;
  } while (token);
  return out;
}

/** `openOnly` : sans les tâches terminées, bien plus rapide sur une liste qui a de l'historique. */
export function readListTasks(list: { id: string; title: string }, openOnly = false): GoogleTaskLite[] {
  const out: GoogleTaskLite[] = [];
  let token: string | undefined;
  do {
    // showAssigned : sans lui, l'API omet les tâches assignées depuis un espace Chat ou un document.
    const options = { maxResults: 100, pageToken: token, showCompleted: !openOnly, showHidden: !openOnly, showAssigned: true };
    const page = Tasks.Tasks!.list(list.id, options as typeof options & Record<string, unknown>);
    (page.items || []).forEach(item => {
      if (item.deleted) return;
      out.push({
        listId: list.id,
        listTitle: list.title,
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
    token = page.nextPageToken;
  } while (token);
  return out;
}

export function setGoogleDone(listId: string, taskId: string, done: boolean): void {
  // `completed: null` est nécessaire pour rouvrir : sans lui l'API garde la date de fin.
  const patch = (done ? { status: 'completed' } : { status: 'needsAction', completed: null }) as GoogleAppsScript.Tasks.Schema.Task;
  Tasks.Tasks!.patch(patch, listId, taskId);
}

export function insertGoogleTask(listId: string, input: { title: string; notes: string; due: string }): { id: string; sourceUrl: string } {
  const task = Tasks.Tasks!.insert({ title: input.title, notes: input.notes, due: gtaskDue(input.due) }, listId);
  return { id: task.id!, sourceUrl: gtaskSourceUrl(task as GoogleTaskLinks) };
}

export function removeGoogleTask(listId: string, taskId: string): void {
  Tasks.Tasks!.remove(listId, taskId);
}

export function createTaskList(title: string): { id: string; title: string } {
  const list = Tasks.Tasklists!.insert({ title });
  return { id: list.id!, title: list.title || title };
}

/** Titre et échéance d'une tâche poussée par l'app (échéance vide = retirée). */
export function patchGoogleTask(listId: string, taskId: string, input: { title: string; due: string }): void {
  const patch = { title: input.title, due: gtaskDue(input.due) || null } as unknown as GoogleAppsScript.Tasks.Schema.Task;
  Tasks.Tasks!.patch(patch, listId, taskId);
}
