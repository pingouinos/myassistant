/**
 * Activité d'une carte (DECISIONS.md D-030) : commentaires et changements,
 * dans l'onglet `Activity` du classeur projet, en ajout seul. Cœur pur.
 */

import { Entity, Schema } from '@myassistant/core';
import { normalizeDueDate } from '../shared/dates';

export type ActivityKind = 'comment' | 'change';

export interface ActivityEntity extends Entity {
  taskId: string;
  /** Date de l'évènement (ISO) ; pour une note migrée, le jour qu'elle portait. */
  at: string;
  by: string;
  kind: string;
  field: string;
  before: string;
  after: string;
  text: string;
}

const s = (column: string) => ({ column, type: 'string' as const, autoCreate: true });

export const ACTIVITY_SCHEMA: Schema<ActivityEntity> = {
  id: s('id'),
  taskId: s('taskId'),
  at: s('at'),
  by: s('by'),
  kind: s('kind'),
  field: s('field'),
  before: s('before'),
  after: s('after'),
  text: s('text'),
  createdAt: { column: 'createdAt', type: 'date', autoCreate: true },
  updatedAt: { column: 'updatedAt', type: 'date', autoCreate: true },
  status: s('status')
};

export interface ActivityItem {
  id: string;
  taskId: string;
  at: string;
  by: string;
  kind: ActivityKind;
  field: string;
  before: string;
  after: string;
  text: string;
  /** Modifié après coup (commentaire corrigé). */
  edited: boolean;
}

/** Une date écrite dans la feuille y devient une vraie date (relue « Tue Dec 22 2026 … ») : remise en ISO. */
const DATE_FIELDS = ['start', 'end', 'due'];

export function toItem(e: ActivityEntity): ActivityItem {
  const value = (v: string) => (DATE_FIELDS.indexOf(e.field || '') >= 0 ? normalizeDueDate(v) : v) || '';
  return {
    id: e.id,
    taskId: e.taskId,
    at: String(e.at || e.createdAt || ''),
    by: String(e.by || ''),
    kind: e.kind === 'change' ? 'change' : 'comment',
    field: e.field || '',
    before: value(e.before || ''),
    after: value(e.after || ''),
    text: e.text || '',
    edited: !!e.updatedAt && !!e.createdAt && String(e.updatedAt) !== String(e.createdAt)
  };
}

/** Plus récent d'abord ; à égalité, l'ordre d'écriture inverse. */
export function sortActivity(items: ActivityItem[]): ActivityItem[] {
  return items.map((it, i) => ({ it, i })).sort((a, b) => (a.it.at < b.it.at ? 1 : a.it.at > b.it.at ? -1 : b.i - a.i)).map(x => x.it);
}

/** Champs dont le tableau de bord rejoue les changements pour retrouver le projet à une date passée. */
export const REPLAYED_FIELDS = ['state', 'start', 'end', 'due', 'inPlanning', 'milestone', 'parentId'];

/** Changements de ces champs à partir de `since` (ISO), du plus ancien au plus récent. */
export function changesSince(items: ActivityItem[], since: string): ActivityItem[] {
  const from = Date.parse(since || '');
  if (isNaN(from)) return [];
  return items
    .filter(it => it.kind === 'change' && REPLAYED_FIELDS.indexOf(it.field) >= 0)
    .filter(it => { const t = Date.parse(it.at || ''); return !isNaN(t) && t >= from; })
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export interface LastComment { at: string; by: string; text: string }

/** Dernier commentaire de chaque tâche (le plus récent par date). */
export function lastComments(items: ActivityItem[]): Record<string, LastComment> {
  const out: Record<string, LastComment> = {};
  const when: Record<string, number> = {};
  items.forEach(it => {
    if (it.kind !== 'comment' || !it.text) return;
    const t = Date.parse(it.at || '');
    if (isNaN(t) || (it.taskId in when && when[it.taskId] > t)) return;
    when[it.taskId] = t;
    out[it.taskId] = { at: it.at, by: it.by, text: it.text };
  });
  return out;
}
