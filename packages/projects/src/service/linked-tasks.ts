/**
 * Effets côté Google Tasks d'un changement fait dans l'app (D-023, D-025,
 * D-030) : terminer ou rouvrir, occurrence suivante d'une tâche récurrente,
 * suppression. Seule la session du compte noté dans `tasksAccount` touche la
 * tâche Google ; sinon, la synchro de ce compte rattrapera l'état (la ligne,
 * modifiée en dernier, l'emporte).
 */

import { SheetRepository } from '@myassistant/core';
import { TaskEntity } from '../model/task';
import { GOOGLE_TASKS_SOURCE, gtaskSourceId, nextSourceUrl, ownsLinkedTask, parseGtaskSourceId } from '../model/gtasks';
import { occurrenceOf, planOccurrences } from '../model/occurrence';
import { insertGoogleTask, removeGoogleTask, setGoogleDone, tasksAccount } from './google-tasks';

export type PushOutcome = 'pushed' | 'not-linked' | 'other-account' | 'failed';

/** Pousse tout de suite l'état terminé / ouvert vers la tâche Google liée, si elle est au compte connecté. */
export function pushLinkedDone(task: TaskEntity, done: boolean): PushOutcome {
  const link = parseGtaskSourceId(task.sourceId);
  if (!link) return 'not-linked';
  if (!ownsLinkedTask(task.tasksAccount, tasksAccount())) return 'other-account';
  try {
    setGoogleDone(link.listId, link.taskId, done);
    return 'pushed';
  } catch (e) {
    console.warn(`Google Task non mise à jour pour ${task.id} : ${e}`);
    return 'failed';
  }
}

export interface LeftGoogleTask {
  id: string;
  title: string;
  tasksAccount: string;
  /** `other-account` : tâche d'un autre compte, à supprimer par lui ; `failed` : Google a refusé. */
  reason: 'other-account' | 'failed';
}

/** Supprime les tâches Google liées que le compte connecté possède ; renvoie le nombre supprimé et les autres. */
export function removeLinkedTasks(tasks: TaskEntity[]): { deleted: number; left: LeftGoogleTask[] } {
  const account = tasksAccount();
  const out = { deleted: 0, left: [] as LeftGoogleTask[] };
  tasks.forEach(t => {
    const link = parseGtaskSourceId(t.sourceId);
    if (!link) return;
    const left = (reason: LeftGoogleTask['reason']) => out.left.push({ id: t.id, title: t.title, tasksAccount: t.tasksAccount || '', reason });
    if (!ownsLinkedTask(t.tasksAccount, account)) return left('other-account');
    try {
      removeGoogleTask(link.listId, link.taskId);
      out.deleted++;
    } catch (e) {
      console.warn(`Google Task non supprimée pour ${t.id} : ${e}`);
      left('failed');
    }
  });
  return out;
}

/**
 * Tâches qui viennent de passer à Done → occurrence suivante pour celles qui
 * se répètent. Une tâche liée à une tâche Google du compte connecté reçoit une
 * nouvelle tâche dans la même liste ; si Google refuse, l'occurrence est quand
 * même créée, sans lien. Renvoie les tâches créées.
 */
export function createNextOccurrences(repo: SheetRepository<TaskEntity>, all: TaskEntity[], doneIds: string[], by: string, today: string): TaskEntity[] {
  const plan = planOccurrences(doneIds, all, today);
  if (!plan.length) return [];
  const account = tasksAccount();
  return repo.insertMany(plan.map(p => {
    const from = all.find(t => t.id === p.fromId) as TaskEntity;
    const next = occurrenceOf(from, p.dueDate, by);
    const link = parseGtaskSourceId(from.sourceId);
    if (link && ownsLinkedTask(from.tasksAccount, account)) {
      try {
        const created = insertGoogleTask(link.listId, { title: from.title, notes: from.description || '', due: p.dueDate });
        next.source = GOOGLE_TASKS_SOURCE;
        next.sourceId = gtaskSourceId(link.listId, created.id);
        next.sourceUrl = nextSourceUrl(from.sourceUrl, created.sourceUrl);
        next.tasksAccount = account;
      } catch (e) {
        console.warn(`Google Task non créée pour l'occurrence suivante de ${from.id} : ${e}`);
      }
    }
    return next;
  }));
}
