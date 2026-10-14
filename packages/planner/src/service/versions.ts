/**
 * Versions figées du planning (figeage) : comme des commits, chaque version
 * enregistre l'état des tâches (dates, avancement) avec un nom et une
 * version parente, ce qui forme un arbre. On compare ensuite le planning
 * courant à n'importe quelle version pour mesurer la dérive.
 *
 * Stockage : un seul onglet « Versions » dans le classeur du planning, une
 * ligne par tâche et par version (les colonnes de version y sont répétées,
 * pour rester lisible et filtrable dans le Sheet). Créé au premier figeage.
 * L'historique de Google Sheets n'est pas utilisé : l'API ne permet ni de
 * nommer une révision ni d'en lire le contenu de façon fiable.
 */

import type { Task } from '../scheduling';
import { getActiveSpreadsheetId, assertCanEdit } from './config';
import { getProjectData } from './tasks';

export const VERSIONS_SHEET_NAME = 'Versions';

export const VERSION_HEADERS = [
  'versionId', 'versionName', 'parentId', 'frozenAt', 'frozenBy', 'note',
  'taskId', 'taskName', 'taskParent', 'start', 'end', 'progress', 'resource'
];

export interface VersionInfo {
  id: string;
  name: string;
  /** Version dont celle-ci descend, vide pour la première. */
  parentId: string;
  /** ISO. */
  frozenAt: string;
  frozenBy: string;
  note: string;
  taskCount: number;
}

export interface BaselineTask {
  id: string;
  name: string;
  parent: string;
  start: string;
  end: string;
  progress: number;
  resource: string;
}

export interface TaskDrift {
  baseStart: string;
  baseEnd: string;
  /** Jours calendaires, positif = plus tard que la version. */
  startShift: number;
  endShift: number;
  /** `added` : tâche absente de la version. */
  status: 'same' | 'moved' | 'added';
}

export interface DriftSummary {
  baselineEnd: string;
  currentEnd: string;
  /** Décalage de la fin du projet, en jours calendaires. */
  endShift: number;
  /** Tâches qui finissent plus tard / plus tôt que dans la version. */
  slipped: number;
  advanced: number;
  added: number;
  removed: number;
}

export interface DriftResult {
  version: VersionInfo;
  byTask: Record<string, TaskDrift>;
  /** Tâches de la version qui n'existent plus. */
  removed: BaselineTask[];
  summary: DriftSummary;
}

const DAY_MS = 86400000;

function dayNumber(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
}

/** Écart en jours calendaires de `before` à `after` ; 0 si l'une des dates manque. */
export function daysBetween(before: string, after: string): number {
  const a = dayNumber(before);
  const b = dayNumber(after);
  return a === null || b === null ? 0 : b - a;
}

/** Prochain identifiant `V<n>` après ceux déjà utilisés. */
export function nextVersionId(existing: string[]): string {
  const max = existing.reduce((acc, id) => {
    const m = /^V(\d+)$/.exec(id || '');
    return m ? Math.max(acc, +m[1]) : acc;
  }, 0);
  return 'V' + (max + 1);
}

/** Lignes à ajouter à l'onglet « Versions » pour figer `tasks` sous `version`. */
export function buildVersionRows(version: Omit<VersionInfo, 'taskCount'>, tasks: Task[]): unknown[][] {
  return tasks.map(t => [
    version.id, version.name, version.parentId, version.frozenAt, version.frozenBy, version.note,
    t.id, t.name, t.parent || '', t.start || '', t.end || '', t.progress || 0, t.resource || ''
  ]);
}

/** Onglet « Versions » (en-têtes compris, dates en AAAA-MM-JJ) → versions dans l'ordre de figeage, et tâches par version. */
export function parseVersions(values: unknown[][]): { versions: VersionInfo[]; tasksByVersion: Record<string, BaselineTask[]> } {
  const versions: VersionInfo[] = [];
  const tasksByVersion: Record<string, BaselineTask[]> = {};
  if (!values.length) return { versions, tasksByVersion };
  const col: Record<string, number> = {};
  values[0].forEach((h, i) => { col[String(h || '').trim()] = i; });
  const cell = (row: unknown[], name: string) => (col[name] === undefined ? '' : String(row[col[name]] ?? '').trim());
  const byId: Record<string, VersionInfo> = {};
  values.slice(1).forEach(row => {
    const id = cell(row, 'versionId');
    if (!id) return;
    if (!byId[id]) {
      byId[id] = {
        id,
        name: cell(row, 'versionName') || id,
        parentId: cell(row, 'parentId'),
        frozenAt: cell(row, 'frozenAt'),
        frozenBy: cell(row, 'frozenBy'),
        note: cell(row, 'note'),
        taskCount: 0
      };
      versions.push(byId[id]);
      tasksByVersion[id] = [];
    }
    const taskId = cell(row, 'taskId');
    if (!taskId) return;
    byId[id].taskCount++;
    tasksByVersion[id].push({
      id: taskId,
      name: cell(row, 'taskName'),
      parent: cell(row, 'taskParent'),
      start: cell(row, 'start').slice(0, 10),
      end: cell(row, 'end').slice(0, 10),
      progress: Number(cell(row, 'progress')) || 0,
      resource: cell(row, 'resource')
    });
  });
  return { versions, tasksByVersion };
}

function latestEnd(dates: string[]): string {
  return dates.filter(d => dayNumber(d) !== null).sort().pop() || '';
}

/** Planning courant comparé à une version : écart par tâche et synthèse. */
export function computeDrift(version: VersionInfo, current: Task[], baseline: BaselineTask[]): DriftResult {
  const base: Record<string, BaselineTask> = {};
  baseline.forEach(b => { base[b.id] = b; });
  const byTask: Record<string, TaskDrift> = {};
  let slipped = 0;
  let advanced = 0;
  let added = 0;
  current.forEach(t => {
    const b = base[t.id];
    if (!b) {
      added++;
      byTask[t.id] = { baseStart: '', baseEnd: '', startShift: 0, endShift: 0, status: 'added' };
      return;
    }
    const startShift = daysBetween(b.start, t.start);
    const endShift = daysBetween(b.end, t.end);
    if (endShift > 0) slipped++;
    if (endShift < 0) advanced++;
    byTask[t.id] = { baseStart: b.start, baseEnd: b.end, startShift, endShift, status: startShift || endShift ? 'moved' : 'same' };
  });
  const currentIds: Record<string, boolean> = {};
  current.forEach(t => { currentIds[t.id] = true; });
  const removed = baseline.filter(b => !currentIds[b.id]);
  const baselineEnd = latestEnd(baseline.map(b => b.end));
  const currentEnd = latestEnd(current.map(t => t.end));
  return {
    version,
    byTask,
    removed,
    summary: { baselineEnd, currentEnd, endShift: daysBetween(baselineEnd, currentEnd), slipped, advanced, added, removed: removed.length }
  };
}

// ----------------------------------------------------------------------
// Accès au classeur
// ----------------------------------------------------------------------

function versionsSheet(create: boolean): GoogleAppsScript.Spreadsheet.Sheet | null {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No source Google Sheet configured.');
  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(VERSIONS_SHEET_NAME);
  if (!sheet && create) {
    sheet = ss.insertSheet(VERSIONS_SHEET_NAME);
    sheet.getRange(1, 1, 1, VERSION_HEADERS.length).setValues([VERSION_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readVersions(): ReturnType<typeof parseVersions> {
  const sheet = versionsSheet(false);
  if (!sheet || sheet.getLastRow() < 1) return { versions: [], tasksByVersion: {} };
  const tz = Session.getScriptTimeZone();
  const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues()
    .map(row => row.map(v => (v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss") : v)));
  return parseVersions(values);
}

export function listVersions(): VersionInfo[] {
  return readVersions().versions;
}

export interface FreezeInput {
  name?: string;
  note?: string;
  /** Version parente ; par défaut la dernière figée. */
  parentId?: string;
}

export function freezeVersion(input: FreezeInput): VersionInfo {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const tasks = getProjectData(true).tasks;
    if (!tasks.length) throw new Error('Nothing to freeze: the planning has no task.');
    const { versions } = readVersions();
    const id = nextVersionId(versions.map(v => v.id));
    const tz = Session.getScriptTimeZone();
    const now = new Date();
    const last = versions[versions.length - 1];
    const parentId = input && input.parentId !== undefined ? input.parentId : (last ? last.id : '');
    const version = {
      id,
      name: (input && input.name || '').trim() || id + ' — ' + Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
      parentId,
      frozenAt: Utilities.formatDate(now, tz, "yyyy-MM-dd'T'HH:mm:ss"),
      frozenBy: Session.getActiveUser().getEmail(),
      note: (input && input.note || '').trim()
    };
    const rows = buildVersionRows(version, tasks);
    const sheet = versionsSheet(true)!;
    const start = sheet.getLastRow() + 1;
    // Texte brut : sinon Sheets convertit dates et identifiants à sa façon.
    const range = sheet.getRange(start, 1, rows.length, VERSION_HEADERS.length);
    range.setNumberFormat('@');
    range.setValues(rows.map(r => r.map(v => String(v))));
    return Object.assign(version, { taskCount: rows.length });
  } finally {
    lock.releaseLock();
  }
}

export function getVersionDrift(versionId: string): DriftResult {
  const { versions, tasksByVersion } = readVersions();
  const version = versions.find(v => v.id === versionId);
  if (!version) throw new Error(`Version ${versionId} not found.`);
  return computeDrift(version, getProjectData(false).tasks, tasksByVersion[versionId] || []);
}
