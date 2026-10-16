/**
 * Activité d'une carte (DECISIONS.md D-030) : commentaires et changements,
 * dans l'onglet `Activity` du classeur projet, en ajout seul. Cœur pur.
 */

import { Entity, Schema } from '@myassistant/core';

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

export function toItem(e: ActivityEntity): ActivityItem {
  return {
    id: e.id,
    taskId: e.taskId,
    at: String(e.at || e.createdAt || ''),
    by: String(e.by || ''),
    kind: e.kind === 'change' ? 'change' : 'comment',
    field: e.field || '',
    before: e.before || '',
    after: e.after || '',
    text: e.text || '',
    edited: !!e.updatedAt && !!e.createdAt && String(e.updatedAt) !== String(e.createdAt)
  };
}

/** Plus récent d'abord ; à égalité, l'ordre d'écriture inverse. */
export function sortActivity(items: ActivityItem[]): ActivityItem[] {
  return items.map((it, i) => ({ it, i })).sort((a, b) => (a.it.at < b.it.at ? 1 : a.it.at > b.it.at ? -1 : b.i - a.i)).map(x => x.it);
}

export interface DatedNote {
  /** `AAAA-MM-JJ`. */
  date: string;
  text: string;
}

const DATED_LINE = /^\s*[-•*]?\s*(\d{1,2})[/.](\d{1,2})[/.](\d{4})\s*[:\-–]\s*(.*)$/;

/**
 * Découpe des notes tenues à la main en commentaires datés : une ligne qui
 * commence par une date (« - 14/08/2026 : … », jour/mois/année) ouvre un
 * commentaire, les lignes suivantes sans date s'y rattachent. Le texte avant
 * la première date reste la description.
 */
export function splitDatedNotes(notes: string): { description: string; comments: DatedNote[] } {
  const lead: string[] = [];
  const comments: DatedNote[] = [];
  String(notes || '').split(/\r?\n/).forEach(line => {
    const m = DATED_LINE.exec(line);
    const day = m ? Number(m[1]) : 0;
    const month = m ? Number(m[2]) : 0;
    if (m && day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const date = `${m[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      comments.push({ date, text: m[4].trim() });
    } else if (comments.length) {
      const last = comments[comments.length - 1];
      last.text = last.text ? last.text + '\n' + line.trim() : line.trim();
    } else {
      lead.push(line);
    }
  });
  comments.forEach(c => { c.text = c.text.replace(/\n+$/, '').trim(); });
  return { description: lead.join('\n').trim(), comments: comments.filter(c => c.text) };
}
