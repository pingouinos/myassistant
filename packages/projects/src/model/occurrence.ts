/**
 * Tâches récurrentes (DECISIONS.md D-025, adaptée à l'arbre de D-030) — cœur
 * pur. Passer à « Done » une tâche Daily, Weekly ou Monthly crée l'occurrence
 * suivante : même parent, tags, porteurs, fréquence, libellé ; échéance
 * suivante (shared/recurrence.ts) ; hors planning, « Not started ».
 */

import { RecurringActionLite, planNextOccurrences, recurrenceStep } from '../shared/recurrence';
import { normalizeDueDate } from '../shared/dates';
import { TaskEntity, isDone } from './task';

/** Une tâche vue par la récurrence : un parent joue le rôle du projet de backlog pour le dédoublonnage. */
function lite(t: TaskEntity): RecurringActionLite {
  return { id: t.id, projectCode: t.parentId || '', description: t.title, frequency: t.frequency, dueDate: normalizeDueDate(t.due), done: isDone(t.state) };
}

/**
 * Tâches qui viennent de passer à Done → occurrences à créer `{ fromId, dueDate }`.
 * Une occurrence déjà ouverte (même parent, libellé, échéance) n'est pas recréée.
 */
export function planOccurrences(doneIds: string[], all: TaskEntity[], today: string): Array<{ fromId: string; dueDate: string }> {
  const live = all.filter(t => t.status !== 'deleted');
  const done = doneIds.map(id => live.find(t => t.id === id)).filter((t): t is TaskEntity => !!t && !!recurrenceStep(t.frequency));
  if (!done.length) return [];
  return planNextOccurrences(done.map(lite), live.map(lite), today);
}

/** L'occurrence suivante de `from`, sans lien Google Tasks (posé par l'appelant s'il crée la tâche). */
export function occurrenceOf(from: TaskEntity, dueDate: string, by: string): Omit<TaskEntity, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    parentId: from.parentId || '',
    title: from.title,
    description: from.description || '',
    state: 'Not started',
    priority: from.priority,
    owner: from.owner,
    ownerPeople: from.ownerPeople,
    tags: (from.tags || []).slice(),
    inPlanning: false,
    start: '',
    end: '',
    due: dueDate,
    progress: null,
    order: from.order,
    dependencies: [],
    milestone: false,
    type: from.type || '',
    frequency: from.frequency,
    source: '',
    sourceId: '',
    sourceUrl: '',
    tasksAccount: '',
    links: from.links || '',
    legacyNotes: '',
    createdBy: by,
    updatedBy: by,
    status: 'active'
  };
}
