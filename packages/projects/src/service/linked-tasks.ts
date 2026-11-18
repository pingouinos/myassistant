/**
 * Effets côté Google Tasks d'un changement fait dans l'app (D-023, D-030) :
 * terminer ou rouvrir, suppression. Seule la session du compte noté dans
 * `tasksAccount` touche la tâche Google ; sinon, la synchro de ce compte rattrapera l'état (la ligne,
 * modifiée en dernier, l'emporte).
 */

import { TaskEntity } from '../model/task';
import { ownsLinkedTask, parseGtaskSourceId } from '../model/gtasks';
import { removeGoogleTask, setGoogleDone, tasksAccount } from './google-tasks';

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
