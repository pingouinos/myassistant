/**
 * « Annuler » (Ctrl+Z) : ce qu'une écriture a changé dans les tâches d'un
 * projet, de quoi le remettre, et le contrôle qui refuse d'écraser le travail
 * d'un autre. Fonctions pures, sans appel Apps Script.
 *
 * Une étape d'annulation est la liste des tâches touchées par une écriture,
 * cascades comprises (report des tâches liées, case « Au planning » des
 * sous-tâches, occurrences d'une série) : pour chacune, ses valeurs d'avant
 * sur les seules colonnes qui ont changé, et sa date de modification juste
 * après l'écriture. L'annulation n'écrit que si chaque tâche porte encore
 * cette date : sinon quelqu'un (ou une autre fenêtre) l'a modifiée depuis.
 */

import { TaskEntity } from './task';

/** Colonnes que l'annulation ne remet jamais : identité, traçabilité, lien Google Tasks. */
const KEPT = new Set(['id', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy', 'template', 'sourceId', 'sourceUrl', 'tasksAccount']);

/** Ce qu'il faut remettre sur une tâche. */
export interface UndoItem {
  id: string;
  /** Date de modification avant l'écriture ; vide pour une tâche créée par elle. */
  from: string;
  /** Date de modification juste après l'écriture : l'annulation exige de la retrouver. */
  at: string;
  /** Valeurs d'avant des colonnes changées ; `{ status: 'deleted' }` retire une tâche créée. */
  before: Record<string, unknown>;
}

/** Une tâche modifiée depuis, qui bloque l'annulation. */
export interface UndoConflict {
  id: string;
  title: string;
  /** Qui l'a modifiée en dernier (e-mail), vide si elle a disparu. */
  by: string;
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);

/** Une colonne que l'annulation peut écrire. */
export function undoableColumn(key: string, columns: string[]): boolean {
  return !KEPT.has(key) && columns.indexOf(key) >= 0;
}

/**
 * Ce que l'écriture a changé, de `before` (lu juste avant, suppressions
 * comprises) à `after` (relu juste après). Une tâche créée par l'écriture
 * (une occurrence de série, par exemple) est retirée à l'annulation.
 */
export function undoItems(before: TaskEntity[], after: TaskEntity[]): UndoItem[] {
  const old = new Map(before.map(t => [t.id, t] as [string, TaskEntity]));
  const out: UndoItem[] = [];
  after.forEach(a => {
    const b = old.get(a.id);
    if (!b) {
      if (a.status !== 'deleted') out.push({ id: a.id, from: '', at: String(a.updatedAt || ''), before: { status: 'deleted' } });
      return;
    }
    if (String(a.updatedAt) === String(b.updatedAt)) return;
    const prev: Record<string, unknown> = {};
    const keys = new Set(Object.keys(a).concat(Object.keys(b)));
    keys.forEach(k => {
      if (KEPT.has(k)) return;
      const was = (b as unknown as Record<string, unknown>)[k];
      if (!same(was, (a as unknown as Record<string, unknown>)[k])) prev[k] = was === undefined ? null : was;
    });
    if (Object.keys(prev).length) out.push({ id: a.id, from: String(b.updatedAt || ''), at: String(a.updatedAt || ''), before: prev });
  });
  return out;
}

/** Tâches modifiées (ou disparues) depuis l'écriture : l'annulation n'écrit rien s'il y en a. */
export function undoConflicts(current: TaskEntity[], items: UndoItem[]): UndoConflict[] {
  const byId = new Map(current.map(t => [t.id, t] as [string, TaskEntity]));
  const out: UndoConflict[] = [];
  items.forEach(i => {
    const t = byId.get(i.id);
    if (!t) { out.push({ id: i.id, title: '', by: '' }); return; }
    if (String(t.updatedAt) !== String(i.at)) out.push({ id: i.id, title: t.title, by: t.updatedBy || '' });
  });
  return out;
}

/** Le patch qui remet une tâche, limité aux colonnes que l'annulation peut écrire. */
export function undoPatch(item: UndoItem, columns: string[]): Partial<TaskEntity> {
  const patch: Record<string, unknown> = {};
  Object.keys(item.before || {}).forEach(k => { if (undoableColumn(k, columns)) patch[k] = item.before[k]; });
  if (patch.status !== undefined && patch.status !== 'deleted') patch.status = 'active';
  return patch as Partial<TaskEntity>;
}
