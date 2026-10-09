/**
 * CRUD des tâches + orchestration de l'auto-scheduling — porté depuis
 * l'ancien DataService.gs. Le calcul pur (cascade/rollup/conflits) vit
 * dans `scheduling/` (testable hors GAS) ; ce fichier ne fait que lire/
 * écrire la feuille et appeler ce moteur.
 */

import {
  Task,
  applyCascadeAndRollup,
  computeCriticalPath,
  computeLockConflicts,
  taskDependsOn,
  wouldCreateParentCycle,
  collectDescendantIds,
  CascadeResult,
  CriticalPathResult
} from '../scheduling';
import { getSchema, getTasksSheet, getResourcesList, Schema } from './schema';
import { assertCanEdit } from './config';
import { CACHE_KEYS, cacheGet, cacheSet, cacheRemove } from './cache';
import { formatDateForClient, formatDateForSheet, parseDependencies, joinDependencies, parseBoolean, clamp } from './utils';
import { getTagsList, ensureTagsRegistered, TagDef } from './tags';
import { Ids } from '@myassistant/core';
import { snapshotTasks, diffSnapshots, appendHistory, detectDirectEdit, recordKnownHash } from './history';

export interface ProjectData {
  schema: Schema;
  tasks: Task[];
  resources: string[];
  tags: TagDef[];
  generatedAt: string;
}

export function getProjectData(forceRefresh: boolean): ProjectData {
  const schema = getSchema(forceRefresh);
  const resources = getResourcesList(forceRefresh);
  const tags = getTagsList(forceRefresh);

  let tasks = forceRefresh ? null : cacheGet<Task[]>(CACHE_KEYS.TASKS);
  if (!tasks) {
    tasks = readAllTasksFromSheet(schema);
    const fresh = tasks;
    safeJournal(() => detectDirectEdit(fresh));
    cacheSet(CACHE_KEYS.TASKS, tasks);
    rebuildIdRowMap(schema);
  }
  computeLockConflicts(tasks); // toujours recalculé, même en cache (coût négligeable)

  return { schema, tasks, resources, tags, generatedAt: new Date().toISOString() };
}

/** Chemin critique du planning courant — voir scheduling/computeCriticalPath. Lit le cache déjà chargé par getProjectData, jamais la feuille elle-même. */
export function getCriticalPath(): CriticalPathResult {
  const schema = getSchema(false);
  let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
  if (!tasks) {
    tasks = readAllTasksFromSheet(schema);
    const fresh = tasks;
    safeJournal(() => detectDirectEdit(fresh));
    cacheSet(CACHE_KEYS.TASKS, tasks);
    rebuildIdRowMap(schema);
  }
  return computeCriticalPath(tasks);
}

export interface TaskFormData {
  id?: string;
  name: string;
  start: string;
  end: string;
  progress?: number;
  dependencies?: string[];
  resource?: string;
  color?: string;
  parent?: string;
  locked?: boolean;
  tags?: string[];
  extra?: Record<string, unknown>;
}

export interface TaskResult extends Task {
  cascaded: CascadeResult['updates'];
  conflicts: CascadeResult['conflicts'];
}

export function createTask(taskFormData: TaskFormData): TaskResult {
  // Généré via Ids.next('TSK') AVANT d'acquérir le verrou ci-dessous : ce
  // générateur a son propre verrou interne (core/ids, LockService), et
  // l'acquérir alors qu'on tient déjà celui de cette fonction n'apporterait
  // rien (la séquence est indépendante du contenu de la feuille) tout en
  // posant une question de ré-entrance inutile à trancher.
  const id = Ids.next('TSK');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    validateTaskInput(taskFormData);

    const sheet = getTasksSheet();
    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);
    const before = snapshotTasks(tasks);

    const task = normalizeIncomingTask(taskFormData) as Task;
    task.id = id;
    if (!task.dependencies) task.dependencies = [];
    ensureTagsRegistered(task.tags || []);

    const nextRow = sheet.getLastRow() + 1;
    const rowArray = taskToRowArray(task, schema);
    sheet.getRange(nextRow, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = nextRow;

    tasks.push(task);
    patchIdRowMap(task.id, nextRow);

    const result = applyCascadeAndRollup(tasks, [task.id], true);
    persistScheduleUpdates(result.updates, schema, sheet);
    const selfUpdate = result.updates.find(u => u.id === task.id);
    if (selfUpdate) {
      task.start = selfUpdate.start;
      task.end = selfUpdate.end;
    }
    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('create', task.id, before, tasks);

    return Object.assign(task, { cascaded: result.updates, conflicts: result.conflicts });
  } finally {
    lock.releaseLock();
  }
}

export function updateTask(taskFormData: TaskFormData): TaskResult {
  if (!taskFormData || !taskFormData.id) throw new Error('Missing task ID for update.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    validateTaskInput(taskFormData);

    const sheet = getTasksSheet();
    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);
    const existing = tasks.find(t => t.id === taskFormData.id);
    const before = snapshotTasks(tasks);

    const task = normalizeIncomingTask(taskFormData) as Task;
    task.id = taskFormData.id!;
    if (!task.dependencies) task.dependencies = existing ? existing.dependencies : [];
    ensureTagsRegistered(task.tags || []);
    const oldParent = existing ? existing.parent : '';

    task.dependencies.forEach(depId => {
      if (depId === task.id) throw new Error('A task cannot depend on itself.');
      if (taskDependsOn(tasks!, depId, task.id)) throw new Error(`Dependency on "${depId}" would create a circular loop.`);
    });

    if (task.parent && wouldCreateParentCycle(tasks, task.id, task.parent)) {
      throw new Error('This parent assignment would create a circular hierarchy.');
    }

    const previousDeps = existing ? existing.dependencies : [];
    const newlyAddedDeps = task.dependencies.filter(d => previousDeps.indexOf(d) === -1);
    if (newlyAddedDeps.length && tasks.some(t => t.parent === task.id)) {
      throw new Error(`Cannot add a dependency on "${task.name}": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.`);
    }

    const row = resolveRow(task.id, schema);
    const rowArray = taskToRowArray(task, schema);
    sheet.getRange(row, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = row;

    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx >= 0) tasks[idx] = task;
    else tasks.push(task);

    const extraParentSeeds: string[] = [];
    if (task.parent) extraParentSeeds.push(task.parent);
    if (oldParent && oldParent !== task.parent) extraParentSeeds.push(oldParent);
    if (tasks.some(x => x.parent === task.id)) extraParentSeeds.push(task.id);

    const result = applyCascadeAndRollup(tasks, [task.id], newlyAddedDeps.length > 0, extraParentSeeds);
    persistScheduleUpdates(result.updates, schema, sheet);
    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('update', task.id, before, tasks);

    return Object.assign(task, { cascaded: result.updates, conflicts: result.conflicts });
  } finally {
    lock.releaseLock();
  }
}

export interface ScheduleResult {
  id: string;
  start: string;
  end: string;
  cascaded: CascadeResult['updates'];
  conflicts: CascadeResult['conflicts'];
}

export function updateTaskSchedule(id: string, startISO: string, endISO: string): ScheduleResult {
  if (!id || !startISO || !endISO) throw new Error('Invalid date parameters.');
  if (String(endISO) < String(startISO)) throw new Error('The end date must be on or after the start date.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    if (!schema.map.start || !schema.map.end) throw new Error('Date columns not found in the sheet.');

    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);
    const t = tasks.find(x => x.id === id);
    const before = snapshotTasks(tasks);
    if (t && t.locked) {
      throw new Error('This task is locked: edit its dates manually via the task form instead of dragging it.');
    }

    const sheet = getTasksSheet();
    const row = resolveRow(id, schema);

    sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet(startISO));
    sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet(endISO));

    if (t) {
      t.start = startISO;
      t.end = endISO;
    }

    const extraParentSeeds = t && t.parent ? [t.parent] : [];
    const result = applyCascadeAndRollup(tasks, [id], false, extraParentSeeds);
    persistScheduleUpdates(result.updates, schema, sheet);
    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('reschedule', id, before, tasks);

    return { id, start: startISO, end: endISO, cascaded: result.updates, conflicts: result.conflicts };
  } finally {
    lock.releaseLock();
  }
}

export interface DeleteResult {
  id: string;
  deletedIds: string[];
  affected: string[];
  cascaded: CascadeResult['updates'];
  conflicts: CascadeResult['conflicts'];
}

export function deleteTask(id: string): DeleteResult {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    const sheet = getTasksSheet();

    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);

    const before = snapshotTasks(tasks);
    const deletedTask = tasks.find(t => t.id === id);
    const formerParent = deletedTask ? deletedTask.parent : '';

    const idsToDelete = schema.map.parent ? collectDescendantIds(tasks, id) : [id];

    idsToDelete.forEach(deleteId => {
      const row = resolveRow(deleteId, schema);
      sheet.deleteRow(row);
      rebuildIdRowMap(schema);
    });

    tasks = tasks.filter(t => idsToDelete.indexOf(t.id) === -1);

    const affectedIds: string[] = [];
    if (schema.map.dependencies) {
      tasks.forEach(t => {
        const remaining = t.dependencies.filter(d => idsToDelete.indexOf(d) === -1);
        if (remaining.length !== t.dependencies.length) {
          t.dependencies = remaining;
          affectedIds.push(t.id);
          const r = resolveRow(t.id, schema);
          sheet.getRange(r, schema.map.dependencies!.index + 1).setValue(joinDependencies(t.dependencies));
        }
      });
    }

    let result: CascadeResult;
    if (formerParent) {
      result = applyCascadeAndRollup(tasks, [], false, [formerParent]);
      persistScheduleUpdates(result.updates, schema, sheet);
    } else {
      result = { updates: [], conflicts: computeLockConflicts(tasks) };
    }

    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('delete', id, before, tasks);
    return { id, deletedIds: idsToDelete, affected: affectedIds, cascaded: result.updates, conflicts: result.conflicts };
  } finally {
    lock.releaseLock();
  }
}

export interface DependencyResult {
  id: string;
  dependencies: string[];
  cascaded: CascadeResult['updates'];
  conflicts: CascadeResult['conflicts'];
}

export function addDependency(fromId: string, toId: string): DependencyResult {
  if (fromId === toId) throw new Error('A task cannot depend on itself.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');

    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);

    const target = tasks.find(t => t.id === toId);
    const source = tasks.find(t => t.id === fromId);
    const before = snapshotTasks(tasks);
    if (!target || !source) throw new Error('Source or target task not found.');

    if (tasks.some(t => t.parent === toId)) {
      throw new Error(`Cannot add a dependency on "${target.name}": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.`);
    }

    if (taskDependsOn(tasks, fromId, toId)) {
      throw new Error('This dependency would create a circular loop between tasks.');
    }

    if (target.dependencies.indexOf(fromId) === -1) target.dependencies.push(fromId);

    const sheet = getTasksSheet();
    const row = resolveRow(toId, schema);
    sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies(target.dependencies));

    const result = applyCascadeAndRollup(tasks, [toId], true);
    persistScheduleUpdates(result.updates, schema, sheet);
    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('add_dependency', toId, before, tasks);

    return { id: toId, dependencies: target.dependencies, cascaded: result.updates, conflicts: result.conflicts };
  } finally {
    lock.releaseLock();
  }
}

export interface RemoveDependencyResult {
  id: string;
  dependencies: string[];
  conflicts: CascadeResult['conflicts'];
}

export function removeDependency(fromId: string, toId: string): RemoveDependencyResult {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    assertCanEdit();
    const schema = getSchema(false);
    if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');

    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);

    const target = tasks.find(t => t.id === toId);
    const before = snapshotTasks(tasks);
    if (!target) throw new Error('Target task not found.');
    target.dependencies = target.dependencies.filter(d => d !== fromId);

    const sheet = getTasksSheet();
    const row = resolveRow(toId, schema);
    sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies(target.dependencies));

    const conflicts = computeLockConflicts(tasks);
    cacheSet(CACHE_KEYS.TASKS, tasks);
    journalMutation('remove_dependency', toId, before, tasks);
    return { id: toId, dependencies: target.dependencies, conflicts };
  } finally {
    lock.releaseLock();
  }
}

export function reorderTask(draggedId: string, targetId: string, insertBefore: boolean): { moved: boolean } {
  if (draggedId === targetId) return { moved: false };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000); // Augmenté de 20s à 30s pour éviter les timeouts
  try {
    assertCanEdit();
    const schema = getSchema(false);
    const sheet = getTasksSheet();

    let tasks = cacheGet<Task[]>(CACHE_KEYS.TASKS);
    if (!tasks) tasks = loadTasksUnderLock(schema);

    const dragged = tasks.find(t => t.id === draggedId);
    const target = tasks.find(t => t.id === targetId);
    if (!dragged || !target) throw new Error('Task not found.');
    if (effectiveParent(dragged, tasks) !== effectiveParent(target, tasks)) {
      throw new Error('Tasks must have the same parent to be reordered this way.');
    }

    const sourceRow = resolveRow(draggedId, schema);
    const targetRow = resolveRow(targetId, schema);
    const rowValues = sheet.getRange(sourceRow, 1, 1, schema.columnCount).getValues();

    // Invalider le cache avant les modifications Sheets pour éviter les surprises
    cacheRemove(CACHE_KEYS.IDROWMAP);

    sheet.deleteRow(sourceRow);

    const destinationRow = insertBefore
      ? (targetRow > sourceRow ? targetRow - 1 : targetRow)
      : (targetRow > sourceRow ? targetRow : targetRow + 1);

    sheet.insertRowBefore(destinationRow);
    sheet.getRange(destinationRow, 1, 1, schema.columnCount).setValues(rowValues);

    // Reconstruire le cache une seule fois après toutes les modifications
    rebuildIdRowMap(schema);
    cacheRemove(CACHE_KEYS.TASKS);
    // Le hash ignore l'ordre des lignes (history.serializeTasks) : pas de recordKnownHash ici.
    safeJournal(() => appendHistory([{
      operation: 'reorder', entityId: draggedId, before: null, after: { relativeTo: targetId, insertBefore }
    }]));

    return { moved: true };
  } finally {
    lock.releaseLock();
  }
}

// -------------------------------------------------------------------
// Fonctions internes
// -------------------------------------------------------------------

/**
 * Parent "effectif" d'une tâche pour la validation de reorderTask — même
 * règle que resolveGanttParentId_/validParentTaskId côté client (voir
 * client.js/gantt-adapter.js) : une tâche parente sans dates propres n'est
 * jamais rendue dans le Gantt, donc ses enfants y apparaissent à plat, au
 * niveau racine, aux yeux de l'utilisateur ET de DHTMLX. Comparer les
 * `parent` bruts ici (plutôt que ce parent "tel qu'affiché") rejetait à
 * tort, avec "Tasks must have the same parent...", tout réordonnancement
 * entre ces enfants "orphelins visuellement" et de vraies tâches racines —
 * pourtant un glisser-déposer parfaitement cohérent à l'écran.
 */
export function effectiveParent(task: Task, tasks: Task[]): string {
  if (!task.parent || task.parent === task.id) return '';
  const parentTask = tasks.find(t => t.id === task.parent);
  return (parentTask && parentTask.start && parentTask.end) ? task.parent : '';
}

/** Lecture fraîche de la feuille par une mutation (cache vide) : détecte au passage une édition directe. */
function loadTasksUnderLock(schema: Schema): Task[] {
  const tasks = readAllTasksFromSheet(schema);
  safeJournal(() => detectDirectEdit(tasks, true));
  return tasks;
}

/** Un échec du journal ne doit jamais annuler (ni faire échouer) une mutation déjà écrite dans Tasks. */
function safeJournal(fn: () => void): void {
  try {
    fn();
  } catch (e) {
    Logger.log(`[planner] TASK_HISTORY: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/** Écrit en un seul lot les deltas de la mutation, puis mémorise le nouveau hash de référence. */
function journalMutation(operation: string, primaryId: string, before: ReturnType<typeof snapshotTasks>, tasks: Task[]): void {
  safeJournal(() => {
    appendHistory(diffSnapshots(before, tasks, operation, primaryId));
    recordKnownHash(tasks);
  });
}

function persistScheduleUpdates(updates: CascadeResult['updates'], schema: Schema, sheet: GoogleAppsScript.Spreadsheet.Sheet): void {
  updates.forEach(u => {
    const row = resolveRow(u.id, schema);
    if (schema.map.start) sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet(u.start));
    if (schema.map.end) sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet(u.end));
    if (u.progress !== undefined && schema.map.progress) sheet.getRange(row, schema.map.progress.index + 1).setValue(u.progress);
  });
}

function readAllTasksFromSheet(schema: Schema): Task[] {
  const sheet = getTasksSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, schema.columnCount).getValues();
  const tasks: Task[] = [];
  values.forEach((row, i) => {
    const idCell = schema.map.id ? row[schema.map.id.index] : '';
    if (idCell === '' || idCell === null || idCell === undefined) return;
    tasks.push(rowToTask(row, schema, i + 2));
  });
  return tasks;
}

function rowToTask(row: unknown[], schema: Schema, rowNumber: number): Task {
  const get = (key: string): unknown => (schema.map[key] ? row[schema.map[key].index] : '');

  const task: Task = {
    id: String(get('id')),
    name: String(get('name') || ''),
    start: formatDateForClient(get('start')) || '',
    end: formatDateForClient(get('end')) || '',
    progress: schema.map.progress ? clamp(Number(get('progress')) || 0, 0, 100) : 0,
    dependencies: schema.map.dependencies ? parseDependencies(get('dependencies')) : [],
    resource: schema.map.resource ? String(get('resource') || '') : '',
    color: schema.map.color ? String(get('color') || '') : '',
    parent: schema.map.parent ? String(get('parent') || '') : '',
    locked: schema.map.locked ? parseBoolean(get('locked')) : false,
    conflict: false,
    // Même parseur que "Dependencies" : une liste séparée par des virgules
    // dans une seule cellule — la sémantique diffère (texte libre plutôt
    // qu'IDs de tâches) mais le format et le parsing sont identiques.
    tags: schema.map.tags ? parseDependencies(get('tags')) : [],
    extra: {},
    row: rowNumber
  };

  schema.extra.forEach(col => {
    task.extra[col.header] = row[col.index];
  });

  return task;
}

function taskToRowArray(task: Task, schema: Schema): unknown[] {
  const row: unknown[] = new Array(schema.columnCount).fill('');

  if (schema.map.id) row[schema.map.id.index] = task.id;
  if (schema.map.name) row[schema.map.name.index] = task.name || '';
  if (schema.map.start) row[schema.map.start.index] = formatDateForSheet(task.start);
  if (schema.map.end) row[schema.map.end.index] = formatDateForSheet(task.end);
  if (schema.map.progress) row[schema.map.progress.index] = clamp(Number(task.progress) || 0, 0, 100);
  if (schema.map.dependencies) row[schema.map.dependencies.index] = joinDependencies(task.dependencies || []);
  if (schema.map.resource) row[schema.map.resource.index] = task.resource || '';
  if (schema.map.color) row[schema.map.color.index] = task.color || '';
  if (schema.map.parent) row[schema.map.parent.index] = task.parent || '';
  if (schema.map.locked) row[schema.map.locked.index] = !!task.locked;
  if (schema.map.tags) row[schema.map.tags.index] = joinDependencies(task.tags || []);

  schema.extra.forEach(col => {
    const hasValue = task.extra && Object.prototype.hasOwnProperty.call(task.extra, col.header);
    row[col.index] = hasValue ? task.extra[col.header] : '';
  });

  return row;
}

function validateTaskInput(data: TaskFormData): void {
  if (!data || typeof data !== 'object') throw new Error('Invalid task data.');
  if (!data.name || !String(data.name).trim()) throw new Error('Task name is required.');
  if (!data.start || !data.end) throw new Error('Start and end dates are required.');
  if (String(data.end) < String(data.start)) throw new Error('The end date must be on or after the start date.');
}

function normalizeIncomingTask(data: TaskFormData): Partial<Task> {
  return {
    id: data.id || '',
    name: String(data.name).trim(),
    start: data.start,
    end: data.end,
    progress: clamp(Number(data.progress) || 0, 0, 100),
    dependencies: Array.isArray(data.dependencies) ? data.dependencies.filter(Boolean) : undefined,
    resource: data.resource ? String(data.resource).trim() : '',
    color: data.color ? String(data.color).trim() : '',
    parent: data.parent ? String(data.parent).trim() : '',
    locked: !!data.locked,
    tags: Array.isArray(data.tags) ? data.tags.map(tag => String(tag).trim()).filter(Boolean) : [],
    extra: data.extra && typeof data.extra === 'object' ? data.extra : {}
  };
}

function resolveRow(id: string, schema: Schema): number {
  let map = cacheGet<Record<string, number>>(CACHE_KEYS.IDROWMAP);
  if (!map) map = rebuildIdRowMap(schema);

  const row = map[id];
  if (row) {
    const sheet = getTasksSheet();
    const cellId = String(sheet.getRange(row, schema.map.id.index + 1).getValue());
    if (cellId === id) return row;
  }

  map = rebuildIdRowMap(schema);
  const resolvedRow = map[id];
  if (!resolvedRow) {
    throw new Error(`Task not found (ID: ${id}). It may have been deleted by another user. Click "Refresh".`);
  }
  return resolvedRow;
}

function rebuildIdRowMap(schema: Schema): Record<string, number> {
  const sheet = getTasksSheet();
  const lastRow = sheet.getLastRow();
  const map: Record<string, number> = {};

  if (lastRow >= 2 && schema.map.id) {
    const ids = sheet.getRange(2, schema.map.id.index + 1, lastRow - 1, 1).getValues();
    ids.forEach((r, i) => {
      const id = String(r[0]);
      if (id) map[id] = i + 2;
    });
  }

  cacheSet(CACHE_KEYS.IDROWMAP, map);
  return map;
}

function patchIdRowMap(id: string, row: number): void {
  const map = cacheGet<Record<string, number>>(CACHE_KEYS.IDROWMAP);
  if (!map) return;
  map[id] = row;
  cacheSet(CACHE_KEYS.IDROWMAP, map);
}
