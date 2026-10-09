/**
 * Journal des mutations (onglet append-only "TASK_HISTORY", propre au classeur
 * planner) — ARCHITECTURE.md §5.4. Chaque mutation serveur de `tasks.ts` y
 * ajoute ses lignes en UN SEUL `setValues` (lot), sous le verrou déjà tenu
 * par la mutation. Le calcul des deltas est pur (testable hors GAS) ; seuls
 * `appendHistory`, `detectDirectEdit` et `getHistoryStats` touchent Apps Script.
 *
 * Le journal ne doit jamais faire échouer une mutation déjà écrite dans
 * `Tasks` : les appelants l'enveloppent dans `safeJournal` (tasks.ts).
 */

import { DriveIndex } from '@myassistant/core';
import type { Task } from '../scheduling';
import { getActiveSpreadsheetId, getCurrentUserEmail } from './config';

export const HISTORY_SHEET_NAME = 'TASK_HISTORY';
export const HISTORY_HEADERS = ['Date', 'Author', 'Operation', 'EntityId', 'Before', 'After'];
export const DIRECT_EDIT_OPERATION = 'direct_sheet_edit';
const HASH_PROPERTY_PREFIX = 'planner_taskhash:';

export interface HistoryEntry {
  operation: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

/** Champs persistés d'une tâche — exclut `row` (positionnel) et `conflict` (calculé). */
function comparable(task: Task): Record<string, unknown> {
  return {
    name: task.name, start: task.start, end: task.end, progress: task.progress,
    dependencies: task.dependencies, resource: task.resource, color: task.color,
    parent: task.parent, locked: task.locked, tags: task.tags, extra: task.extra
  };
}

/** Copie profonde des tâches avant mutation, indexée par id. */
export function snapshotTasks(tasks: Task[]): Map<string, Record<string, unknown>> {
  const snap = new Map<string, Record<string, unknown>>();
  tasks.forEach(t => snap.set(t.id, JSON.parse(JSON.stringify(comparable(t)))));
  return snap;
}

/**
 * Entrées de journal entre un instantané et l'état courant : création,
 * suppression, ou delta (champs modifiés uniquement). La tâche `primaryId`
 * porte `operation` ; toute autre tâche touchée (cascade, rollup, nettoyage
 * de dépendances) est journalisée en `cascade`.
 */
export function diffSnapshots(
  before: Map<string, Record<string, unknown>>,
  tasks: Task[],
  operation: string,
  primaryId: string
): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  const seen = new Set<string>();

  tasks.forEach(t => {
    seen.add(t.id);
    const prev = before.get(t.id);
    const next = comparable(t);
    const op = t.id === primaryId ? operation : 'cascade';
    if (!prev) {
      entries.push({ operation: t.id === primaryId ? operation : 'cascade_create', entityId: t.id, before: null, after: next });
      return;
    }
    const b: Record<string, unknown> = {};
    const a: Record<string, unknown> = {};
    Object.keys(next).forEach(k => {
      if (JSON.stringify(prev[k]) !== JSON.stringify(next[k])) {
        b[k] = prev[k];
        a[k] = next[k];
      }
    });
    if (Object.keys(a).length) entries.push({ operation: op, entityId: t.id, before: b, after: a });
  });

  before.forEach((prev, id) => {
    if (!seen.has(id)) {
      entries.push({ operation: id === primaryId ? operation : 'cascade_delete', entityId: id, before: prev, after: null });
    }
  });

  return entries;
}

/** Contenu normalisé de la feuille, insensible à l'ordre des lignes (reorderTask ne change pas le hash). */
export function serializeTasks(tasks: Task[]): string {
  return JSON.stringify(
    tasks.slice().sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).map(t => [t.id, comparable(t)])
  );
}

function hashProperty(): string {
  return HASH_PROPERTY_PREFIX + (getActiveSpreadsheetId() || '');
}

/** Mémorise le hash de l'état connu — à appeler à la fin de chaque mutation (sous verrou). */
export function recordKnownHash(tasks: Task[]): void {
  PropertiesService.getScriptProperties().setProperty(hashProperty(), DriveIndex.contentHash(serializeTasks(tasks)));
}

/**
 * Compare une lecture FRAÎCHE de la feuille au dernier hash connu ; si
 * différent, une édition hors application a eu lieu → entrée synthétique.
 * Premier appel : simple amorçage, aucune entrée. Ne bloque jamais : si le
 * verrou est tenu par une autre exécution (mutation en cours, la feuille est
 * peut-être à mi-écriture), on saute — la détection se refera à la lecture
 * suivante. `holdsLock` : l'appelant (une mutation) tient déjà le verrou.
 */
export function detectDirectEdit(tasks: Task[], holdsLock = false): void {
  const lock = LockService.getScriptLock();
  if (!holdsLock && !lock.tryLock(0)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const key = hashProperty();
    const known = props.getProperty(key);
    const current = DriveIndex.contentHash(serializeTasks(tasks));
    if (known === current) return;
    props.setProperty(key, current);
    if (known) {
      appendHistory([{ operation: DIRECT_EDIT_OPERATION, entityId: '', before: { hash: known }, after: { hash: current } }]);
    }
  } finally {
    if (!holdsLock) lock.releaseLock();
  }
}

function ensureHistorySheet(): GoogleAppsScript.Spreadsheet.Sheet {
  const ss = SpreadsheetApp.openById(getActiveSpreadsheetId());
  let sheet = ss.getSheetByName(HISTORY_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(HISTORY_SHEET_NAME);
    sheet.getRange(1, 1, 1, HISTORY_HEADERS.length).setValues([HISTORY_HEADERS]).setFontWeight('bold').setBackground('#f1f3f4');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** Ajoute toutes les entrées en un seul appel `setValues`. */
export function appendHistory(entries: HistoryEntry[]): void {
  if (!entries.length) return;
  const now = new Date().toISOString();
  const author = getCurrentUserEmail();
  const rows = entries.map(e => [
    now, author, e.operation, e.entityId,
    e.before ? JSON.stringify(e.before) : '',
    e.after ? JSON.stringify(e.after) : ''
  ]);
  const sheet = ensureHistorySheet();
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HISTORY_HEADERS.length).setValues(rows);
}

export interface HistoryStats {
  entries: number;
  characters: number;
  cells: number;
  avgCharactersPerEntry: number;
}

/** Volumétrie du journal, pour suivre la croissance (voir ARCHITECTURE.md §5.4, purge/archivage). */
export function getHistoryStats(): HistoryStats {
  const sheet = SpreadsheetApp.openById(getActiveSpreadsheetId()).getSheetByName(HISTORY_SHEET_NAME);
  const lastRow = sheet ? sheet.getLastRow() : 0;
  if (!sheet || lastRow < 2) return { entries: 0, characters: 0, cells: 0, avgCharactersPerEntry: 0 };
  const values = sheet.getRange(2, 1, lastRow - 1, HISTORY_HEADERS.length).getValues();
  const characters = values.reduce((sum, row) => sum + row.reduce((s, c) => s + String(c).length, 0), 0);
  return {
    entries: values.length,
    characters,
    cells: values.length * HISTORY_HEADERS.length,
    avgCharactersPerEntry: Math.round(characters / values.length)
  };
}
