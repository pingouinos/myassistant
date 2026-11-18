/**
 * Occurrences d'une série (DECISIONS.md D-033) — cœur pur. Une occurrence
 * reprend de sa série le libellé numéroté, la description, les porteurs, les
 * tags, la priorité, la nature, les champs personnalisés et la case « Au planning » ; elle est datée
 * par la règle (model/recurrence.ts) et commence « Not started ».
 */

import { OccurrenceLite, isOccurrenceMark } from './recurrence';
import { TaskEntity } from './task';

/** Une sous-tâche vue par la régénération de sa série. */
export function occurrenceLite(t: TaskEntity): OccurrenceLite {
  const untouched = String(t.state || '').trim().toLowerCase() === 'not started' && !(Number(t.progress) > 0);
  return { id: t.id, title: t.title, start: t.start || '', end: t.end || '', untouched, mark: isOccurrenceMark(t.recurrence) ? t.recurrence : null };
}

export function occurrenceOf(
  series: TaskEntity, occ: { n: number; title: string; start: string; end: string }, order: number, by: string
): Omit<TaskEntity, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    parentId: series.id,
    title: occ.title,
    description: series.description || '',
    state: 'Not started',
    priority: series.priority,
    owner: series.owner,
    ownerPeople: series.ownerPeople,
    tags: (series.tags || []).slice(),
    inPlanning: !!series.inPlanning,
    start: occ.start,
    end: occ.end,
    due: occ.end,
    progress: null,
    order,
    dependencies: [],
    milestone: false,
    locked: '',
    type: series.type || '',
    frequency: '',
    recurrence: { series: series.id, n: occ.n },
    source: '',
    sourceId: '',
    sourceUrl: '',
    tasksAccount: '',
    links: series.links || '',
    customFields: series.customFields ? { ...series.customFields } : null,
    template: false,
    activeFields: (series.activeFields || []).slice(),
    watchers: series.watchers ? series.watchers.slice() : null,
    effort: series.effort === undefined ? null : series.effort,
    assignments: series.assignments ? { ...series.assignments } : null,
    createdBy: by,
    updatedBy: by,
    status: 'active'
  };
}
