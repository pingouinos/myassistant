/**
 * Tâches, activité et tags d'un projet (DECISIONS.md D-030). Chaque appel
 * ouvre le projet avec les droits de la personne connectée (openProject),
 * vérifie son rôle, puis applique les règles de l'arbre (model/tree.ts).
 */

import { SheetRepository } from '@myassistant/core';
import { canEdit } from '../model/access';
import {
  TaskEntity, TaskInput, TaskPayload, TASKS_SCHEMA, FieldChange,
  inputToPatch, isDone, isLocked, toNode, toPayload, trackedChanges, withPlannedDeadline
} from '../model/task';
import { ActivityEntity, ActivityItem, ACTIVITY_SCHEMA, sortActivity, toItem } from '../model/activity';
import {
  MAX_DEPTH, PlanningChange, Rollup, TaskOrigin, Tree,
  buildTree, canMove, defaultInPlanning, depthOf, descendants, planningChanges, rollup
} from '../model/tree';
import { DateChange, absorbMove, cascade, placeByDuration, wouldCycle } from '../model/schedule';
import { normalizeDeps } from '../model/deps';
import { WorkCalendar } from '../model/calendar';
import { normalizeDueDate } from '../shared/dates';
import { TASKS_SHEET, ACTIVITY_SHEET, TAGS_SHEET, TAGS_HEADERS } from '../model/schema';
import { ProjectInfo, calendarOf, info, me, openProject } from './workspace';
import { readRows, withLock, writeRows } from './sheets';
import { LeftGoogleTask, createNextOccurrences, pushLinkedDone, removeLinkedTasks } from './linked-tasks';

const shortId = (prefix: string): string => prefix + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);

/**
 * Une date ISO écrite dans la feuille y devient une vraie date, relue
 * « Tue Dec 22 2026 00:00:00 GMT+0100 … » : les dates sont remises en ISO à la
 * lecture, sinon les comparer (fin avant début, report, Activité) donne n'importe quoi.
 */
class TaskRepository extends SheetRepository<TaskEntity> {
  findAll(includeDeleted = false): TaskEntity[] {
    return super.findAll(includeDeleted).map(withIsoDates);
  }

  updateMany(patches: Array<{ id: string } & Partial<TaskEntity>>): TaskEntity[] {
    return super.updateMany(patches).map(withIsoDates);
  }
}

function withIsoDates(t: TaskEntity): TaskEntity {
  return { ...t, start: normalizeDueDate(t.start), end: normalizeDueDate(t.end), due: normalizeDueDate(t.due) };
}

export function tasksRepo(workbookId: string): SheetRepository<TaskEntity> {
  return new TaskRepository(workbookId, TASKS_SHEET, TASKS_SCHEMA, () => shortId('T'));
}

function activityRepo(workbookId: string): SheetRepository<ActivityEntity> {
  return new SheetRepository<ActivityEntity>(workbookId, ACTIVITY_SHEET, ACTIVITY_SCHEMA, () => shortId('A'));
}

/** Ouvre le projet et exige le droit d'écrire. */
function editable(code: unknown): { workbookId: string; ss: GoogleAppsScript.Spreadsheet.Spreadsheet; cal: WorkCalendar } {
  const p = openProject(code);
  if (!canEdit(p.role)) throw new Error('Lecture seule : tu es lecteur de ce projet.');
  return { workbookId: p.entry.workbookId, ss: p.ss, cal: calendarOf(p) };
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  gmailLabelId: string;
}

function readTags(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): Tag[] {
  return readRows(ss, TAGS_SHEET, TAGS_HEADERS)
    .filter(r => String(r[0] || '').trim())
    .map(r => ({ id: String(r[0]).trim(), name: String(r[1] || '').trim(), color: String(r[2] || '').trim(), gmailLabelId: String(r[3] || '').trim() }));
}

export interface Board {
  project: ProjectInfo;
  tasks: TaskPayload[];
  tags: Tag[];
  /** Dates, avancement et compteurs hors planning de chaque tâche qui a des enfants. */
  rollups: Record<string, Rollup>;
  maxDepth: number;
  today: string;
}

export function today(): string {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

export function getBoard(code: unknown): Board {
  const p = openProject(code);
  const project = info(p);
  const repo = tasksRepo(p.entry.workbookId);
  const tasks = repo.findAllBackfilled().map(toPayload);
  const tree = buildTree(tasks.map(toNode));
  const day = today();
  const rollups: Record<string, Rollup> = {};
  tree.children.forEach((_kids, id) => { rollups[id] = rollup(tree, id, day); });
  return { project, tasks, tags: readTags(p.ss), rollups, maxDepth: MAX_DEPTH, today: day };
}

export function loadTree(repo: SheetRepository<TaskEntity>): { tasks: TaskEntity[]; tree: Tree } {
  const tasks = repo.findAll();
  return { tasks, tree: buildTree(tasks.map(t => toNode(toPayload(t)))) };
}

/** Inscrit des changements dans l'Activité du projet, au nom de la personne connectée. */
export function logChanges(workbookId: string, entries: Array<{ taskId: string; change: FieldChange }>): void {
  if (!entries.length) return;
  const at = new Date().toISOString();
  const by = me();
  activityRepo(workbookId).insertMany(entries.map(e => ({
    taskId: e.taskId, at, by, kind: 'change', field: e.change.field, before: e.change.before, after: e.change.after, text: '', status: 'active'
  })));
}

function applyPlanning(repo: SheetRepository<TaskEntity>, tasks: TaskEntity[], changes: PlanningChange[], by: string): Array<{ taskId: string; change: FieldChange }> {
  if (!changes.length) return [];
  repo.updateMany(changes.map(c => ({ id: c.id, inPlanning: c.inPlanning, updatedBy: by })));
  return changes.map(c => {
    const before = tasks.find(t => t.id === c.id);
    return { taskId: c.id, change: { field: 'inPlanning', before: before && before.inPlanning ? 'oui' : 'non', after: c.inPlanning ? 'oui' : 'non' } };
  });
}

export interface NewTaskInput extends TaskInput {
  /** Où la tâche est créée : fixe la case « Au planning » par défaut. */
  origin?: TaskOrigin;
}

export function createTask(code: unknown, input: NewTaskInput): TaskPayload {
  // Ouvrir le projet (plusieurs lectures) hors du verrou : il est partagé par tous les utilisateurs.
  const { workbookId, cal } = editable(code);
  return withLock(() => {
    const repo = tasksRepo(workbookId);
    const { tasks, tree } = loadTree(repo);
    const parentId = String(input.parentId || '').trim();
    const parent = parentId ? tree.byId.get(parentId) : undefined;
    if (parentId && !parent) throw new Error('Tâche parente introuvable.');
    if (parent && depthOf(tree, parent.id) >= MAX_DEPTH) throw new Error(`Quatre niveaux au plus : ajoute plutôt une liste de contrôle à « ${parent.title} ».`);

    const inPlanning = input.inPlanning !== undefined ? !!input.inPlanning : defaultInPlanning(input.origin || 'kanban', parent);
    const patch = withPlannedDeadline(withDurationDates(inputToPatch({ state: 'Not started', priority: '', ...input, title: input.title }), input, undefined, tasks, inPlanning, cal), inPlanning);
    const parentEntity = parent ? tasks.find(t => t.id === parent.id) : undefined;
    const siblings = parentId ? tree.children.get(parentId) || [] : tree.roots;
    const by = me();
    const created = repo.insert({
      ...(patch as TaskEntity),
      parentId,
      inPlanning,
      tags: patch.tags || (parentEntity ? parentEntity.tags || [] : []),
      order: patch.order !== undefined ? patch.order : siblings.length,
      createdBy: by,
      updatedBy: by,
      status: 'active'
    } as Omit<TaskEntity, 'id' | 'createdAt' | 'updatedAt'>);

    const log = [{ taskId: created.id, change: { field: 'created', before: '', after: created.title } }];
    if (parent && inPlanning) log.push(...applyPlanning(repo, tasks, planningChanges(tree, parent.id, true), by));
    const placed = created.dependencies && created.dependencies.length ? reschedule(repo, created, true, by, cal) : { log: [], count: 0, self: undefined };
    log.push(...placed.log);
    logChanges(workbookId, log);
    return toPayload(placed.self ? { ...created, start: placed.self.start, end: placed.self.end, due: placed.self.end } : created);
  });
}

export interface TaskUpdate {
  task: TaskPayload;
  /** Occurrence suivante créée en passant à Done une tâche récurrente (D-025). */
  next?: TaskPayload;
  /** Tâches dépendantes reportées par ce changement (model/schedule.ts). */
  rescheduled?: number;
}

/**
 * Passer à Done ou en sortir pousse tout de suite l'état vers la tâche Google
 * liée, si elle est au compte connecté ; passer à Done une tâche récurrente
 * crée son occurrence suivante.
 */
export function updateTask(code: unknown, id: string, input: TaskInput): TaskUpdate {
  const { workbookId, cal } = editable(code);
  return withLock(() => {
    const repo = tasksRepo(workbookId);
    const current = repo.findById(id);
    if (!current || current.status === 'deleted') throw new Error('Tâche introuvable.');
    const { parentId: _p, inPlanning: _i, ...rest } = input;
    const planned = input.inPlanning !== undefined ? !!input.inPlanning : !!current.inPlanning;
    const all = repo.findAll();
    const patch = withPlannedDeadline(withDurationDates(inputToPatch(rest), input, current, all, planned, cal), planned);
    const start = patch.start !== undefined ? patch.start : current.start;
    const end = patch.end !== undefined ? patch.end : current.end;
    if (start && end && end < start) throw new Error('La fin ne peut pas précéder le début.');
    if (patch.dependencies) {
      patch.dependencies = normalizeDeps(patch.dependencies, id);
      const payloads = all.map(toPayload);
      const loop = patch.dependencies.map(t => t.split(':')[0]).find(d => wouldCycle(payloads, d, id));
      if (loop) throw new Error('Ce lien créerait une boucle entre les tâches.');
    }
    const linksBefore = (current.dependencies || []).join(',');
    const deps = patch.dependencies || current.dependencies || [];
    const moved = patch.start !== undefined && !!patch.start && patch.start !== current.start;
    // Déplacée à la main alors qu'elle est liée : le décalage du lien qui la tient absorbe le déplacement (D-031).
    if (planned && moved && !isLocked({ ...current, ...patch }) && !all.some(t => t.parentId === id && t.inPlanning)) {
      const kept = absorbMove(all.map(toPayload), id, start, end, deps, !!(patch.milestone !== undefined ? patch.milestone : current.milestone), cal);
      if (kept) patch.dependencies = kept;
    }
    const by = me();
    const updated = repo.update(id, { ...patch, updatedBy: by });
    const log = trackedChanges(current, patch).map(change => ({ taskId: id, change }));
    // Un enregistrement de fiche renvoie dates et liens inchangés : seul un vrai changement recale le planning.
    const datesChanged = updated.start !== current.start || updated.end !== current.end;
    const linksChanged = (updated.dependencies || []).join(',') !== linksBefore;
    const lockChanged = isLocked(current) !== isLocked(updated) || !!current.milestone !== !!updated.milestone;
    const pushed = datesChanged || linksChanged || lockChanged ? reschedule(repo, updated, true, by, cal) : { log: [], count: 0, self: undefined };
    log.push(...pushed.log);
    if (pushed.self) Object.assign(updated, { start: pushed.self.start, end: pushed.self.end, due: pushed.self.end });
    const done = isDone(updated.state);
    let next: TaskEntity | undefined;
    if (done !== isDone(current.state)) {
      pushLinkedDone(updated, done);
      if (done) next = createNextOccurrences(repo, repo.findAll(), [id], by, today())[0];
      if (next) log.push({ taskId: next.id, change: { field: 'created', before: '', after: next.title } });
    }
    logChanges(workbookId, log);
    const res: TaskUpdate = { task: toPayload(updated) };
    if (next) res.next = toPayload(next);
    if (pushed.count) res.rescheduled = pushed.count;
    return res;
  });
}

/**
 * Tâche au planning dont seule la durée est saisie (pas de début) : elle
 * commence le lendemain de ses prédécesseurs, ou aujourd'hui sans
 * prédécesseur daté (elle a alors une barre, qu'on peut relier). Une tâche
 * déjà datée, un jalon ou un parent (dates cumulées) ne sont pas touchés.
 */
function withDurationDates(
  patch: Partial<TaskEntity>, input: TaskInput, current: TaskEntity | undefined, all: TaskEntity[], planned: boolean, cal: WorkCalendar
): Partial<TaskEntity> {
  const merged = { ...(current || {}), ...patch } as TaskEntity;
  // Un jalon n'a pas de durée (0 jour, comme dans MS Project) : il se date sans qu'on la saisisse.
  const days = merged.milestone ? 1 : Math.round(Number(input.duration));
  if (!planned || !(days >= 1) || merged.start) return patch;
  if (current && all.some(t => t.parentId === current.id && t.inPlanning && t.status !== 'deleted')) return patch;
  const others = all.filter(t => t.status !== 'deleted' && (!current || t.id !== current.id)).map(toPayload);
  return { ...patch, ...placeByDuration(others, merged.dependencies || [], days, today(), !!merged.milestone, cal) };
}

/**
 * Après un changement de dates, de liens ou de verrou d'une tâche au
 * planning : recale les tâches qui en dépendent (model/schedule.ts), et la
 * tâche elle-même avec `includeSelf`. Renvoie les changements à inscrire dans
 * l'Activité, le nombre de suivantes recalées et les nouvelles dates de la
 * tâche si elle a bougé.
 */
function reschedule(
  repo: SheetRepository<TaskEntity>, task: TaskEntity, includeSelf: boolean, by: string, cal: WorkCalendar
): { log: Array<{ taskId: string; change: FieldChange }>; count: number; self?: DateChange } {
  if (!task.inPlanning) return { log: [], count: 0 };
  const all = repo.findAll();
  const moves = cascade(all.map(toPayload), [task.id], includeSelf, cal);
  if (!moves.length) return { log: [], count: 0 };
  const byId = new Map(all.map(t => [t.id, t]));
  repo.updateMany(moves.map(m => ({ id: m.id, start: m.start, end: m.end, due: m.end, updatedBy: by })));
  const log: Array<{ taskId: string; change: FieldChange }> = [];
  moves.forEach(m => {
    const old = byId.get(m.id) as TaskEntity;
    trackedChanges(old, { start: m.start, end: m.end }).forEach(change => log.push({ taskId: m.id, change }));
  });
  return { log, count: moves.filter(m => m.id !== task.id).length, self: moves.find(m => m.id === task.id) };
}

/** Change le parent (`''` = racine) en respectant la profondeur ; une tâche au planning y fait entrer son nouveau parent. */
export function moveTask(code: unknown, id: string, newParentId: string, order?: number): TaskPayload[] {
  const { workbookId } = editable(code);
  return withLock(() => {
    const repo = tasksRepo(workbookId);
    const { tasks, tree } = loadTree(repo);
    const target = String(newParentId || '').trim();
    const check = canMove(tree, id, target);
    if (!check.ok) {
      throw new Error({
        self: 'Une tâche ne peut pas être son propre parent.',
        descendant: 'Impossible de déplacer une tâche sous l\'une de ses sous-tâches.',
        depth: 'Quatre niveaux au plus : ce déplacement en ferait un cinquième.',
        unknown: 'Tâche introuvable.'
      }[check.reason]);
    }
    const by = me();
    const current = tasks.find(t => t.id === id) as TaskEntity;
    const patch: Partial<TaskEntity> = { parentId: target, updatedBy: by };
    if (order !== undefined) patch.order = Number(order);
    repo.update(id, patch);
    const log = [{ taskId: id, change: { field: 'parentId', before: current.parentId || '', after: target } }].filter(l => l.change.before !== l.change.after);
    if (target && current.inPlanning) {
      const moved = buildTree(tasks.map(t => toNode(toPayload(t.id === id ? { ...t, parentId: target } : t))));
      log.push(...applyPlanning(repo, tasks, planningChanges(moved, target, true), by));
    }
    logChanges(workbookId, log);
    return repo.findAll().map(toPayload);
  });
}

/** Coche ou décoche « Au planning » avec la cascade de l'arbre ; renvoie les tâches modifiées. */
export function setInPlanning(code: unknown, id: string, value: boolean): TaskPayload[] {
  const { workbookId } = editable(code);
  return withLock(() => {
    const repo = tasksRepo(workbookId);
    const { tasks, tree } = loadTree(repo);
    const changes = planningChanges(tree, id, !!value);
    logChanges(workbookId, applyPlanning(repo, tasks, changes, me()));
    const ids = changes.map(c => c.id);
    return repo.findAll().filter(t => ids.indexOf(t.id) >= 0).map(toPayload);
  });
}

export interface TaskDeletion {
  /** IDs retirés : la tâche et toute sa branche. */
  ids: string[];
  /** Tâches Google du compte connecté supprimées avec elles. */
  googleTasksDeleted: number;
  /** Tâches Google liées laissées en place : celles d'un autre compte, ou refusées par Google. */
  googleTasksLeft: LeftGoogleTask[];
}

/**
 * Retire une tâche et toute sa branche (suppression logique) ; supprime aussi
 * les tâches Google liées du compte connecté, sauf avec `keepGoogle` (« Retirer
 * du projet » : une tâche importée qui n'a rien à faire là reste dans Google).
 * La synchro ne réimporte jamais une tâche Google dont la ligne est supprimée,
 * et « À trier » ne la propose plus.
 */
export function deleteTask(code: unknown, id: string, keepGoogle = false): TaskDeletion {
  const { workbookId } = editable(code);
  return withLock(() => {
    const repo = tasksRepo(workbookId);
    const { tasks, tree } = loadTree(repo);
    if (!tree.byId.has(id)) throw new Error('Tâche introuvable.');
    const ids = [id].concat(descendants(tree, id).map(d => d.id));
    const by = me();
    repo.updateMany(ids.map(x => ({ id: x, status: 'deleted' as const, updatedBy: by })));
    logChanges(workbookId, [{ taskId: id, change: { field: 'deleted', before: '', after: String(ids.length) } }]);
    if (keepGoogle) return { ids, googleTasksDeleted: 0, googleTasksLeft: [] };
    const google = removeLinkedTasks(tasks.filter(t => ids.indexOf(t.id) >= 0));
    return { ids, googleTasksDeleted: google.deleted, googleTasksLeft: google.left };
  });
}

// --- Activité -----------------------------------------------------------------

export function listActivity(code: unknown, taskId: string): ActivityItem[] {
  const p = openProject(code);
  return sortActivity(activityRepo(p.entry.workbookId).findBy(a => a.taskId === taskId).map(toItem));
}

export function addComment(code: unknown, taskId: string, text: string): ActivityItem {
  const body = String(text || '').trim();
  if (!body) throw new Error('Le commentaire est vide.');
  const { workbookId } = editable(code);
  return withLock(() => {
    if (!tasksRepo(workbookId).findById(taskId)) throw new Error('Tâche introuvable.');
    const entry = activityRepo(workbookId).insert({
      taskId, at: new Date().toISOString(), by: me(), kind: 'comment', field: '', before: '', after: '', text: body, status: 'active'
    });
    return toItem(entry);
  });
}

function ownComment(repo: SheetRepository<ActivityEntity>, id: string): ActivityEntity {
  const entry = repo.findById(id);
  if (!entry || entry.status === 'deleted' || entry.kind !== 'comment') throw new Error('Commentaire introuvable.');
  if (String(entry.by || '').toLowerCase() !== me()) throw new Error('Seul l\'auteur peut modifier ou supprimer ce commentaire.');
  return entry;
}

export function editComment(code: unknown, id: string, text: string): ActivityItem {
  const body = String(text || '').trim();
  if (!body) throw new Error('Le commentaire est vide.');
  const { workbookId } = editable(code);
  return withLock(() => {
    const repo = activityRepo(workbookId);
    ownComment(repo, id);
    return toItem(repo.update(id, { text: body }));
  });
}

export function deleteComment(code: unknown, id: string): string {
  const { workbookId } = editable(code);
  return withLock(() => {
    const repo = activityRepo(workbookId);
    ownComment(repo, id);
    repo.softDelete(id);
    return id;
  });
}

// --- Tags ---------------------------------------------------------------------

/** Tags du projet, pour tout membre (l'administration n'a pas besoin des tâches). */
export function listTags(code: unknown): Tag[] {
  return readTags(openProject(code).ss);
}

export interface TagInput { id?: string; name: string; color?: string }

export function saveTag(code: unknown, input: TagInput): Tag[] {
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Donne un nom au tag.');
  const { ss } = editable(code);
  return withLock(() => {
    const tags = readTags(ss);
    if (tags.some(t => t.name.toLowerCase() === name.toLowerCase() && t.id !== input.id)) throw new Error(`Le tag « ${name} » existe déjà.`);
    const i = input.id ? tags.findIndex(t => t.id === input.id) : -1;
    const value: Tag = { id: i >= 0 ? tags[i].id : shortId('G'), name, color: String(input.color || '').trim(), gmailLabelId: i >= 0 ? tags[i].gmailLabelId : '' };
    if (i >= 0) tags[i] = value;
    else tags.push(value);
    writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map(t => [t.id, t.name, t.color, t.gmailLabelId]));
    return tags;
  });
}

/** Retire le tag de la liste ; les tâches qui le portent le perdent à leur prochaine lecture côté client. */
export function deleteTag(code: unknown, id: string): Tag[] {
  const { ss } = editable(code);
  return withLock(() => {
    const tags = readTags(ss).filter(t => t.id !== id);
    writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map(t => [t.id, t.name, t.color, t.gmailLabelId]));
    return tags;
  });
}
