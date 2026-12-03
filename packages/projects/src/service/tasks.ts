/**
 * Tâches, activité et tags d'un projet (DECISIONS.md D-030). Chaque appel
 * ouvre le projet avec les droits de la personne connectée (openProject),
 * vérifie son rôle, puis applique les règles de l'arbre (model/tree.ts).
 */

import { SheetRepository } from '@myassistant/core';
import { canEdit } from '../model/access';
import {
  TaskEntity, TaskInput, TaskPayload, TASKS_SCHEMA, FieldChange,
  inputToPatch, isDone, isLocked, ownersOf, toNode, toPayload, trackedChanges, withPlannedDeadline
} from '../model/task';
import { ActivityEntity, ActivityItem, ACTIVITY_SCHEMA, changesSince, lastComments, LastComment, sortActivity, toItem } from '../model/activity';
import { SlipFacts, slipFacts } from '../model/slips';
import {
  MAX_DEPTH, PlanningChange, Rollup, TaskOrigin, Tree,
  buildTree, canMove, defaultInPlanning, depthOf, descendants, planningChanges, rollup
} from '../model/tree';
import { DateChange, absorbMove, cascade, placeByDuration, wouldCycle } from '../model/schedule';
import { depIds, isRelative, keepTrashedLinks, normalizeDeps } from '../model/deps';
import { WorkCalendar } from '../model/calendar';
import { normalizeDueDate } from '../shared/dates';
import { TASKS_SHEET, ACTIVITY_SHEET, TAGS_SHEET, TAGS_HEADERS } from '../model/schema';
import { refreshReadme } from './readme';
import { OpenedProject, ProjectInfo, appUrl, calendarOf, info, me, openProject } from './workspace';
import { readRows, withLock, writeRows } from './sheets';
import { LeftGoogleTask, pushLinkedDone, removeLinkedTasks } from './linked-tasks';
import { TrashEntry, deletionBatch, trashEntries } from '../model/trash';
import { ownsLinkedTask, parseGtaskSourceId } from '../model/gtasks';
import { SeriesRule, isOccurrenceMark, isSeriesRule, normalizeRule, occurrenceDates, occurrenceEnd, planSeries } from '../model/recurrence';
import { occurrenceLite, occurrenceOf } from '../model/occurrence';
import { FieldDef, mergeValues, readValues, valueChanges } from '../model/fields';
import { readFields } from './fields';
import { NewTaskRow, branchOf, branchStart, childrenHeight, copyBranch, copyChildren, duplicateBranch, duplicateRoots, fitsUnder } from '../model/templates';
import { OwnerPerson, addedOwners } from '../shared/owners';
import { projectRoleOf } from '../model/access';
import { ImportItem, ImportKind, TAGGED_KINDS, TaggedKind, duplicateOf, importRows, isKindTemplate, kindTagName, parseImportText } from '../model/import-list';
import { ownerNameKey, pickDirectoryMatch } from '../shared/owners';
import { searchDirectory } from '../shared/people';
import { CompletedCard, isMailAuthError, mailAuthError, mailAuthorizationUrl, sendAssignment, sendCompletion } from './notify';
import { watcherMails } from '../model/watchers';
import { ZohoExportOptions, normalizeExportOptions, zohoCsv, zohoDateChanges, zohoFileName } from '../model/zoho-export';
import { freezeVersion, getVersion } from './versions';
import { PlanWarnings, planPeople, planRows, readPlanFile } from '../model/plan-import';
import { currentRev } from './revisions';

const shortId = (prefix: string): string => prefix + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);

/**
 * Espace de travail des appels sur les tâches : le projet, ou ses modèles
 * (« Modèles », D-034). Dans l'espace des modèles, les mêmes appels lisent et
 * modifient les branches modèles comme des tâches, sans e-mail ni récurrence.
 */
export type Space = 'tasks' | 'templates';

export function inTemplates(space: unknown): boolean {
  return space === 'templates';
}

/**
 * Une date ISO écrite dans la feuille y devient une vraie date, relue
 * « Tue Dec 22 2026 00:00:00 GMT+0100 … » : les dates sont remises en ISO à la
 * lecture, sinon les comparer (fin avant début, report, Activité) donne n'importe quoi.
 */
class TaskRepository extends SheetRepository<TaskEntity> {
  constructor(workbookId: string, private readonly templates = false) {
    super(workbookId, TASKS_SHEET, TASKS_SCHEMA, () => shortId('T'));
  }

  /**
   * Tâches du projet, sans les modèles : aucune vue, synchro ni calcul ne les
   * voit (model/templates.ts). Ouvert sur l'espace des modèles, l'inverse.
   */
  findAll(includeDeleted = false): TaskEntity[] {
    return super.findAll(includeDeleted).filter(t => !!t.template === this.templates).map(withIsoDates);
  }

  findAllBackfilled(includeDeleted = false): TaskEntity[] {
    return super.findAllBackfilled(includeDeleted).filter(t => !!t.template === this.templates);
  }

  /** `findAllBackfilled` et `findTemplates` en une seule lecture de l'onglet (ouverture du tableau). */
  findAllAndTemplates(): { tasks: TaskEntity[]; templates: TaskEntity[] } {
    const all = super.findAllBackfilled(false);
    return { tasks: all.filter(t => !!t.template === this.templates), templates: all.filter(t => !!t.template).map(withIsoDates) };
  }

  /** Lignes des modèles seulement, quel que soit l'espace ouvert. */
  findTemplates(): TaskEntity[] {
    return super.findAll(false).filter(t => !!t.template).map(withIsoDates);
  }

  updateMany(patches: Array<{ id: string } & Partial<TaskEntity>>): TaskEntity[] {
    return super.updateMany(patches).map(withIsoDates);
  }
}

function withIsoDates(t: TaskEntity): TaskEntity {
  return { ...t, start: normalizeDueDate(t.start), end: normalizeDueDate(t.end), due: normalizeDueDate(t.due) };
}

export function tasksRepo(workbookId: string, templates = false): TaskRepository {
  return new TaskRepository(workbookId, templates);
}

function activityRepo(workbookId: string): SheetRepository<ActivityEntity> {
  return new SheetRepository<ActivityEntity>(workbookId, ACTIVITY_SHEET, ACTIVITY_SCHEMA, () => shortId('A'));
}

/**
 * Champs personnalisés saisis → colonne `customFields` à écrire (absente si la
 * saisie n'en porte pas). Une tâche sans valeur garde une cellule vide.
 */
function fieldsPatch(input: TaskInput, current: TaskEntity | undefined, fields: () => FieldDef[]): Partial<TaskEntity> {
  if (!input.fields) return {};
  const merged = mergeValues(fields(), readValues(current && current.customFields), input.fields);
  return { customFields: Object.keys(merged).length ? merged : null };
}

/** Ouvre le projet et exige le droit d'écrire. */
export function editable(code: unknown): { p: OpenedProject; workbookId: string; ss: GoogleAppsScript.Spreadsheet.Spreadsheet; cal: WorkCalendar } {
  const p = openProject(code);
  if (!canEdit(p.role)) throw new Error('Lecture seule : tu es lecteur de ce projet.');
  return { p, workbookId: p.entry.workbookId, ss: p.ss, cal: calendarOf(p) };
}

/** Résultat des e-mails « carte confiée ». */
interface OwnerMails {
  /** Personnes prévenues. */
  sent: string[];
  /** Personnes non prévenues faute d'autorisation d'envoyer des e-mails. */
  unsent: string[];
  /** Message (avec le lien d'autorisation) à montrer, si l'autorisation manque. */
  authError?: string;
}

/**
 * Prévient par e-mail chaque personne devenue responsable de la carte (avec
 * une adresse, pas soi-même) : Google Tasks ne sait pas assigner une tâche à
 * quelqu'un d'autre. Un échec d'envoi n'annule pas l'enregistrement ; sans
 * l'autorisation d'envoyer des e-mails, personne n'est prévenu et le résultat
 * porte le lien pour l'accorder.
 */
function notifyNewOwners(p: OpenedProject, before: OwnerPerson[], task: TaskEntity): OwnerMails {
  const self = me();
  const added = addedOwners(before, ownersOf(task), self);
  const out: OwnerMails = { sent: [], unsent: [] };
  if (!added.length) return out;
  const url = appUrl();
  const names = (list: OwnerPerson[]) => list.map(person => person.name || person.email);
  if (mailAuthorizationUrl()) return { sent: [], unsent: names(added), authError: mailAuthError(url).message };
  const byUser = p.users.find(u => u.email === self);
  const byName = (byUser && byUser.name) || self;
  added.forEach((person, i) => {
    if (out.authError) return;
    try {
      sendAssignment({
        to: person.email, byName, projectCode: p.entry.code, projectName: p.entry.name, taskId: task.id, title: task.title,
        due: task.due || task.end || '', appUrl: url, hasAccess: projectRoleOf(person.email, p.users, p.members, p.domainRead) !== 'none',
        projectColor: p.entry.color
      });
      out.sent.push(person.name || person.email);
    } catch (e) {
      if (isMailAuthError(e)) {
        out.authError = mailAuthError(url).message;
        out.unsent = names(added.slice(i));
      } else {
        console.warn(`E-mail à ${person.email} non envoyé : ${(e as Error).message}`);
      }
    }
  });
  return out;
}

/**
 * Prévient les observateurs des cartes qui viennent de passer à Done : un seul
 * e-mail par personne pour tout le geste, avec le dernier commentaire de
 * chaque carte. L'Activité de chaque carte garde qui a été prévenu. Comme
 * pour les responsables, un échec d'envoi n'annule rien. `quiet` (synchro
 * automatique) : sans autorisation d'envoyer des e-mails, on n'insiste pas.
 */
export function notifyWatchers(p: OpenedProject, closed: TaskEntity[], quiet = false): OwnerMails {
  const out: OwnerMails = { sent: [], unsent: [] };
  const mails = watcherMails(closed.filter(t => !t.template), me());
  if (!mails.length) return out;
  const names = (list: OwnerPerson[]) => list.map(person => person.name || person.email);
  const url = appUrl();
  if (mailAuthorizationUrl()) return quiet ? out : { sent: [], unsent: names(mails.map(m => m.person)), authError: mailAuthError(url).message };
  const workbookId = p.entry.workbookId;
  const comments = lastComments(activityRepo(workbookId).findAll().map(toItem));
  const self = me();
  const byUser = p.users.find(u => u.email === self);
  const byName = (byUser && byUser.name) || self;
  const nameOf = (email: string) => { const u = p.users.find(x => x.email === String(email || '').toLowerCase()); return (u && u.name) || email; };
  const byId = new Map(closed.map(t => [t.id, t] as [string, TaskEntity]));
  const told: Record<string, string[]> = {};
  let stopped = false;
  mails.forEach((m, i) => {
    if (stopped) return;
    const cards: CompletedCard[] = m.taskIds.map(id => {
      const c = comments[id];
      return { taskId: id, title: (byId.get(id) as TaskEntity).title, lastComment: c ? c.text : '', lastCommentBy: c ? nameOf(c.by) : '' };
    });
    try {
      sendCompletion({
        to: m.person.email, byName, projectCode: p.entry.code, projectName: p.entry.name, projectColor: p.entry.color, cards, appUrl: url,
        hasAccess: projectRoleOf(m.person.email, p.users, p.members, p.domainRead) !== 'none'
      });
      const name = m.person.name || m.person.email;
      out.sent.push(name);
      m.taskIds.forEach(id => (told[id] = told[id] || []).push(name));
    } catch (e) {
      if (isMailAuthError(e)) {
        stopped = true;
        if (!quiet) {
          out.authError = mailAuthError(url).message;
          out.unsent = names(mails.slice(i).map(x => x.person));
        }
      } else {
        console.warn(`E-mail à ${m.person.email} non envoyé : ${(e as Error).message}`);
      }
    }
  });
  const log = Object.keys(told).map(taskId => ({ taskId, change: { field: 'watchersNotified', before: '', after: told[taskId].join(', ') } }));
  try {
    if (log.length) withLock(workbookId, () => logChanges(workbookId, log));
  } catch (e) {
    console.warn(`Observateurs prévenus mais non inscrits dans l'Activité : ${(e as Error).message}`);
  }
  return out;
}

/** Fusionne deux résultats d'e-mails (responsables puis observateurs). */
function mergeMails(a: OwnerMails, b: OwnerMails): OwnerMails {
  const sent = a.sent.slice();
  b.sent.forEach(n => { if (sent.indexOf(n) < 0) sent.push(n); });
  if (a.authError) return { sent, unsent: a.unsent, authError: a.authError };
  return { sent, unsent: b.unsent, authError: b.authError };
}

/** Copie dans la réponse ce que l'interface doit dire des e-mails. */
function reportMails(res: { notified?: string[]; unnotified?: string[]; mailAuthError?: string }, mails: OwnerMails): void {
  if (mails.sent.length) res.notified = mails.sent;
  if (mails.authError) {
    res.unnotified = mails.unsent;
    res.mailAuthError = mails.authError;
  }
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
  /** Modèles du projet, proposés par « Depuis un modèle ». */
  templates: TemplateInfo[];
  /** Champs personnalisés du projet, dans l'ordre d'affichage. */
  fields: FieldDef[];
  /** Dates, avancement et compteurs hors planning de chaque tâche qui a des enfants. */
  rollups: Record<string, Rollup>;
  maxDepth: number;
  today: string;
  /** Révision du classeur lue avant les tâches : le signal de présence dit qui a écrit depuis. */
  rev: number;
}

export function today(): string {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

export function getBoard(code: unknown, space?: Space): Board {
  const p = openProject(code);
  const project = info(p);
  // Lue avant les tâches : une écriture pendant la lecture se signale (au pire deux fois), jamais ne se perd.
  const rev = currentRev(p.entry.workbookId);
  const repo = tasksRepo(p.entry.workbookId, inTemplates(space));
  const read = repo.findAllAndTemplates();
  const tasks = read.tasks.map(toPayload);
  const tree = buildTree(tasks.map(toNode));
  const day = today();
  const rollups: Record<string, Rollup> = {};
  tree.children.forEach((_kids, id) => { rollups[id] = rollup(tree, id, day); });
  return { project, tasks, tags: readTags(p.ss), templates: templateInfos(read.templates), fields: readFields(p.ss), rollups, maxDepth: MAX_DEPTH, today: day, rev };
}

export interface ExportFile {
  filename: string;
  content: string;
  rows: number;
}

/** « Exporter pour Zoho Projects » : les tâches du projet choisies par les options (hors modèles et corbeille) en CSV. */
export function exportZoho(code: unknown, options?: Partial<ZohoExportOptions>): ExportFile {
  const p = openProject(code);
  const tasks = tasksRepo(p.entry.workbookId).findAllBackfilled().map(toPayload);
  const out = zohoCsv(tasks, readFields(p.ss), normalizeExportOptions(options));
  return { filename: zohoFileName(p.entry.code, today()), content: out.csv, rows: out.rows };
}

/** Dates à reporter dans Zoho depuis une version figée, pour les mêmes tâches que l'export. */
export function exportZohoChanges(code: unknown, versionId: string, options?: Partial<ZohoExportOptions>): ExportFile {
  const p = openProject(code);
  const baseline = getVersion(code, String(versionId || '')).tasks;
  const tasks = tasksRepo(p.entry.workbookId).findAllBackfilled().map(toPayload);
  const out = zohoDateChanges(tasks, baseline, normalizeExportOptions(options));
  return { filename: zohoFileName(p.entry.code, today(), 'zoho_dates_' + String(versionId).replace(/[^A-Za-z0-9]+/g, '')), content: out.csv, rows: out.rows };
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

export function createTask(code: unknown, input: NewTaskInput, space?: Space): CreatedTask {
  // Ouvrir le projet (plusieurs lectures) hors du verrou : il est partagé par tous les utilisateurs.
  const { p, workbookId, ss, cal } = editable(code);
  const template = inTemplates(space);
  if (template && input.recurrence) throw new Error(NO_TEMPLATE_RECURRENCE);
  const saved = withLock(workbookId, () => {
    const repo = tasksRepo(workbookId, template);
    const { tasks, tree } = loadTree(repo);
    const parentId = String(input.parentId || '').trim();
    const parent = parentId ? tree.byId.get(parentId) : undefined;
    if (parentId && !parent) throw new Error('Tâche parente introuvable.');
    if (parent && depthOf(tree, parent.id) >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : « ${parent.title} » ne peut plus avoir de sous-tâches.`);

    const inPlanning = input.inPlanning !== undefined ? !!input.inPlanning : defaultInPlanning(input.origin || 'kanban', parent);
    const rule = input.recurrence ? seriesRule(input.recurrence, parent ? depthOf(tree, parent.id) + 1 : 1, !!input.milestone, cal) : null;
    const patch = withPlannedDeadline(withDurationDates(inputToPatch({ state: 'Not started', priority: '', ...input, title: input.title }), input, undefined, tasks, inPlanning, cal), inPlanning);
    if (rule) Object.assign(patch, seriesPatch(rule, cal));
    Object.assign(patch, fieldsPatch(input, undefined, () => readFields(ss)));
    const parentEntity = parent ? tasks.find(t => t.id === parent.id) : undefined;
    const siblings = parentId ? tree.children.get(parentId) || [] : tree.roots;
    const by = me();
    const created = repo.insert({
      ...(patch as TaskEntity),
      parentId,
      inPlanning,
      tags: patch.tags || (parentEntity ? parentEntity.tags || [] : []),
      order: patch.order !== undefined ? patch.order : siblings.length,
      template,
      createdBy: by,
      updatedBy: by,
      status: 'active'
    } as Omit<TaskEntity, 'id' | 'createdAt' | 'updatedAt'>);

    const log = [{ taskId: created.id, change: { field: 'created', before: '', after: created.title } }];
    if (parent && inPlanning) log.push(...applyPlanning(repo, tasks, planningChanges(tree, parent.id, true), by));
    if (rule) log.push(...applySeries(repo, created, by, cal));
    const placed = created.dependencies && created.dependencies.length ? reschedule(repo, created, true, by, cal) : { log: [], count: 0, self: undefined };
    log.push(...placed.log);
    logChanges(workbookId, log);
    return placed.self ? { ...created, start: placed.self.start, end: placed.self.end, due: placed.self.end } : created;
  });
  // Hors du verrou : l'envoi des e-mails ne bloque pas les autres utilisateurs.
  const created: CreatedTask = toPayload(saved);
  // Un modèle ne confie rien à personne : les porteurs ne sont prévenus que sur les cartes créées depuis lui.
  if (!template) reportMails(created, notifyNewOwners(p, [], saved));
  return created;
}

export interface TaskUpdate {
  task: TaskPayload;
  /** Série enregistrée : nombre d'occurrences qu'elle compte désormais (D-033). */
  occurrences?: number;
  /** Tâches dépendantes reportées par ce changement (model/schedule.ts). */
  rescheduled?: number;
  /** Nouveaux responsables prévenus par e-mail. */
  notified?: string[];
  /** Nouveaux responsables non prévenus : l'envoi d'e-mails n'est pas autorisé. */
  unnotified?: string[];
  /** Message à afficher, avec le lien `[mail-auth:URL]` pour autoriser l'envoi. */
  mailAuthError?: string;
}

/** Carte créée, avec ce qu'il faut dire des e-mails aux responsables. */
export type CreatedTask = TaskPayload & Pick<TaskUpdate, 'notified' | 'unnotified' | 'mailAuthError'>;

/**
 * Passer à Done ou en sortir pousse tout de suite l'état vers la tâche Google
 * liée, si elle est au compte connecté. Avec `recurrence`, la tâche devient
 * (ou reste) une série et ses occurrences suivent sa règle ; `null` la rend
 * ordinaire, ses sous-tâches restent.
 */
export function updateTask(code: unknown, id: string, input: TaskInput, space?: Space): TaskUpdate {
  const { p, workbookId, ss, cal } = editable(code);
  const template = inTemplates(space);
  if (template && input.recurrence) throw new Error(NO_TEMPLATE_RECURRENCE);
  let ownersBefore: OwnerPerson[] = [];
  let saved: TaskEntity | null = null;
  let closed: TaskEntity | null = null;
  const res = withLock(workbookId, (): TaskUpdate => {
    const repo = tasksRepo(workbookId, template);
    const current = repo.findById(id);
    if (!current || current.status === 'deleted') throw new Error('Tâche introuvable.');
    ownersBefore = ownersOf(current);
    const { parentId: _p, inPlanning: _i, ...rest } = input;
    const planned = input.inPlanning !== undefined ? !!input.inPlanning : !!current.inPlanning;
    const rows = repo.findAll(true);
    const all = rows.filter(t => t.status !== 'deleted');
    const hasRecurrence = Object.prototype.hasOwnProperty.call(input, 'recurrence');
    const rule = hasRecurrence && input.recurrence ? seriesRule(input.recurrence, depthFor(all, id), false, cal, current, all) : null;
    const patch = withPlannedDeadline(withDurationDates(inputToPatch(rest), input, current, all, planned, cal), planned);
    if (rule) Object.assign(patch, seriesPatch(rule, cal));
    else if (hasRecurrence && isSeriesRule(current.recurrence)) Object.assign(patch, { recurrence: null, frequency: '' });
    let fieldDefs: FieldDef[] = [];
    Object.assign(patch, fieldsPatch(input, current, () => (fieldDefs = readFields(ss))));
    const start = patch.start !== undefined ? patch.start : current.start;
    const end = patch.end !== undefined ? patch.end : current.end;
    if (start && end && end < start) throw new Error('La fin ne peut pas précéder le début.');
    if (patch.dependencies) {
      patch.dependencies = normalizeDeps(patch.dependencies, id);
      // La fiche ne montre pas les liens vers la corbeille : ils restent, pour revenir avec la tâche restaurée.
      const trashed = new Set(rows.filter(t => t.status === 'deleted').map(t => t.id));
      patch.dependencies = keepTrashedLinks(patch.dependencies, current.dependencies, trashed, id);
      const payloads = all.map(toPayload);
      const loop = patch.dependencies.map(t => t.split(':')[0]).find(d => wouldCycle(payloads, d, id));
      if (loop) throw new Error('Ce lien créerait une boucle entre les tâches.');
      // Seuls les liens ajoutés sont vérifiés : un lien ancien ne bloque pas l'enregistrement de la fiche.
      const before = new Set(depIds(current.dependencies));
      const family = depIds(patch.dependencies).find(d => !before.has(d) && isRelative(all, d, id));
      if (family) throw new Error('Une tâche ne peut pas dépendre de sa tâche parente ni de ses sous-tâches.');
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
    if (patch.customFields !== undefined) {
      valueChanges(fieldDefs, readValues(current.customFields), readValues(patch.customFields)).forEach(change => log.push({ taskId: id, change }));
    }
    // Un enregistrement de fiche renvoie dates et liens inchangés : seul un vrai changement recale le planning.
    const datesChanged = updated.start !== current.start || updated.end !== current.end;
    const linksChanged = (updated.dependencies || []).join(',') !== linksBefore;
    const lockChanged = isLocked(current) !== isLocked(updated) || !!current.milestone !== !!updated.milestone;
    const pushed = datesChanged || linksChanged || lockChanged ? reschedule(repo, updated, true, by, cal) : { log: [], count: 0, self: undefined };
    log.push(...pushed.log);
    if (pushed.self) Object.assign(updated, { start: pushed.self.start, end: pushed.self.end, due: pushed.self.end });
    const done = isDone(updated.state);
    if (done !== isDone(current.state)) pushLinkedDone(updated, done);
    if (done && !isDone(current.state) && !template) closed = updated;
    if (rule) log.push(...applySeries(repo, updated, by, cal));
    logChanges(workbookId, log);
    const res: TaskUpdate = { task: toPayload(updated) };
    if (rule) res.occurrences = repo.findAll().filter(t => isOccurrenceMark(t.recurrence) && t.recurrence.series === id).length;
    if (pushed.count) res.rescheduled = pushed.count;
    if (!template && Object.prototype.hasOwnProperty.call(input, 'owners')) saved = updated;
    return res;
  });
  const ownerMails = saved ? notifyNewOwners(p, ownersBefore, saved) : { sent: [], unsent: [] };
  reportMails(res, closed ? mergeMails(ownerMails, notifyWatchers(p, [closed])) : ownerMails);
  return res;
}

// --- Actions groupées (vue Liste) ----------------------------------------------

/** Champs qu'une action groupée peut changer : les autres passent par la fiche. */
const BULK_FIELDS = ['state', 'priority', 'owners', 'tags', 'due'] as const;
/** Garde-fou : une sélection plus grande vient d'une erreur, pas d'un geste. */
export const BULK_MAX = 500;

export interface BulkChange { id: string; input: TaskInput }

export interface BulkUpdate {
  tasks: TaskPayload[];
  /** Cartes au planning dont l'échéance n'a pas changé : leur fin fait foi, elle se règle dans le Gantt. */
  plannedKept: number;
  notified?: string[];
  unnotified?: string[];
  mailAuthError?: string;
}

/**
 * Plusieurs cartes en une écriture : statut, priorité, responsables, tags ou
 * échéance, chacune avec sa propre saisie (le client calcule les ajouts et
 * retraits de tags et de responsables carte par carte). Une carte au planning
 * garde son échéance, qui suit sa fin. Comme la fiche : Activité, tâche
 * Google liée cochée ou décochée, e-mail aux nouveaux responsables.
 */
export function updateTasks(code: unknown, changes: BulkChange[], space?: Space): BulkUpdate {
  const list = Array.isArray(changes) ? changes : [];
  if (list.length > BULK_MAX) throw new Error(`Trop de cartes à la fois (${BULK_MAX} au plus).`);
  const { p, workbookId } = editable(code);
  const template = inTemplates(space);
  const owned: Array<{ before: OwnerPerson[]; task: TaskEntity }> = [];
  const closed: TaskEntity[] = [];
  const res = withLock(workbookId, (): BulkUpdate => {
    const repo = tasksRepo(workbookId, template);
    const byId = new Map(repo.findAll().map(t => [t.id, t] as [string, TaskEntity]));
    const by = me();
    let plannedKept = 0;
    const patches: Array<{ id: string } & Partial<TaskEntity>> = [];
    const log: Array<{ taskId: string; change: FieldChange }> = [];
    const seen = new Set<string>();
    list.forEach(c => {
      const id = String((c && c.id) || '');
      const current = byId.get(id);
      if (!current) throw new Error('Tâche introuvable : rechargez la page.');
      if (seen.has(id)) return;
      seen.add(id);
      const input: TaskInput = {};
      const has = (k: string) => !!c.input && Object.prototype.hasOwnProperty.call(c.input, k);
      BULK_FIELDS.forEach(k => { if (has(k)) (input as Record<string, unknown>)[k] = (c.input as Record<string, unknown>)[k]; });
      if (has('due') && current.inPlanning) { delete input.due; plannedKept++; }
      const patch = inputToPatch(input);
      if (!Object.keys(patch).length) return;
      patches.push({ id, ...patch, updatedBy: by });
      trackedChanges(current, patch).forEach(change => log.push({ taskId: id, change }));
    });
    const updated = patches.length ? repo.updateMany(patches) : [];
    updated.forEach(u => {
      const current = byId.get(u.id) as TaskEntity;
      if (isDone(u.state) !== isDone(current.state)) pushLinkedDone(u, isDone(u.state));
      if (!template && isDone(u.state) && !isDone(current.state)) closed.push(u);
      if (!template && patches.some(x => x.id === u.id && x.ownerPeople !== undefined)) owned.push({ before: ownersOf(current), task: u });
    });
    logChanges(workbookId, log);
    return { tasks: updated.map(toPayload), plannedKept };
  });
  const mails: OwnerMails = { sent: [], unsent: [] };
  owned.forEach(o => {
    if (mails.authError) return;
    const m = notifyNewOwners(p, o.before, o.task);
    m.sent.forEach(n => { if (mails.sent.indexOf(n) < 0) mails.sent.push(n); });
    if (m.authError) { mails.authError = m.authError; mails.unsent = m.unsent; }
  });
  reportMails(res, closed.length && !mails.authError ? mergeMails(mails, notifyWatchers(p, closed)) : mails);
  return res;
}

// --- Séries (tâches récurrentes, D-033) ----------------------------------------

/** La copie d'un modèle ne reprend pas la récurrence (model/templates.ts) : un modèle n'en porte pas. */
const NO_TEMPLATE_RECURRENCE = 'Un modèle ne peut pas être récurrent : rends récurrente la carte créée depuis lui.';

function depthFor(all: TaskEntity[], id: string): number {
  return depthOf(buildTree(all.map(t => toNode(toPayload(t)))), id);
}

/**
 * Règle d'une série saisie, vérifiée : la série doit pouvoir porter des
 * sous-tâches (pas au dernier niveau), ne pas être un jalon ni une
 * occurrence, et une tâche qui a déjà des sous-tâches à elle ne devient pas
 * une série.
 */
function seriesRule(
  input: Partial<SeriesRule>, depth: number, milestone: boolean, cal: WorkCalendar, current?: TaskEntity, all: TaskEntity[] = []
): SeriesRule {
  if (depth >= MAX_DEPTH) throw new Error(`Une tâche récurrente porte ses occurrences en sous-tâches : elle ne peut pas être au dernier niveau (${MAX_DEPTH}e).`);
  if (milestone || (current && current.milestone)) throw new Error('Un jalon ne peut pas être récurrent.');
  if (current && isOccurrenceMark(current.recurrence)) throw new Error('Une occurrence ne peut pas porter elle-même une récurrence.');
  if (current && !isSeriesRule(current.recurrence) && all.some(t => t.parentId === current.id && t.status !== 'deleted')) {
    throw new Error('Cette tâche a déjà des sous-tâches : crée plutôt la tâche récurrente à côté.');
  }
  return normalizeRule(input, cal);
}

/** Colonnes de la série elle-même : sa règle, son rythme (badge ↻) et l'étendue de ses occurrences. */
function seriesPatch(rule: SeriesRule, cal: WorkCalendar): Partial<TaskEntity> {
  const dates = occurrenceDates(rule, cal);
  const end = occurrenceEnd(dates[dates.length - 1], rule.duration, cal);
  return { recurrence: rule, frequency: rule.pattern, milestone: false, start: dates[0], end, due: end };
}

/**
 * Fait suivre aux occurrences la règle de la série : crée celles qui
 * manquent, retire (avec leur tâche Google) celles pas commencées qui ne
 * tombent plus sur le rythme, et recopie sur les autres pas commencées le
 * titre numéroté, les porteurs, tags, priorité et nature de la série.
 */
function applySeries(repo: SheetRepository<TaskEntity>, series: TaskEntity, by: string, cal: WorkCalendar): Array<{ taskId: string; change: FieldChange }> {
  const rule = series.recurrence as SeriesRule;
  const kids = repo.findAll().filter(t => t.parentId === series.id);
  const plan = planSeries(series.id, series.title, rule, kids.map(occurrenceLite), cal);
  const log: Array<{ taskId: string; change: FieldChange }> = [];
  if (plan.remove.length) {
    repo.updateMany(plan.remove.map(id => ({ id, status: 'deleted' as const, updatedBy: by })));
    removeLinkedTasks(kids.filter(k => plan.remove.indexOf(k.id) >= 0));
    plan.remove.forEach(id => log.push({ taskId: id, change: { field: 'deleted', before: '', after: '1' } }));
  }
  if (plan.refresh.length) {
    repo.updateMany(plan.refresh.map(r => ({
      id: r.id, title: r.title, recurrence: { series: series.id, n: r.n }, owner: series.owner, ownerPeople: series.ownerPeople,
      tags: (series.tags || []).slice(), priority: series.priority, type: series.type || '', inPlanning: !!series.inPlanning, updatedBy: by
    })));
  }
  if (plan.create.length) {
    repo.insertMany(plan.create.map(c => occurrenceOf(series, c, c.n - 1, by)))
      .forEach(t => log.push({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
  }
  return log;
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
export function moveTask(code: unknown, id: string, newParentId: string, order?: number | null, space?: Space): TaskPayload[] {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId, inTemplates(space));
    const { tasks, tree } = loadTree(repo);
    const target = String(newParentId || '').trim();
    const check = canMove(tree, id, target);
    if (!check.ok) {
      throw new Error({
        self: 'Une tâche ne peut pas être son propre parent.',
        descendant: 'Impossible de déplacer une tâche sous l\'une de ses sous-tâches.',
        depth: `${MAX_DEPTH} niveaux au plus : ce déplacement en ferait un de trop.`,
        unknown: 'Tâche introuvable.'
      }[check.reason]);
    }
    const by = me();
    const current = tasks.find(t => t.id === id) as TaskEntity;
    const patch: Partial<TaskEntity> = { parentId: target, updatedBy: by };
    if (order !== undefined && order !== null) patch.order = Number(order);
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
export function setInPlanning(code: unknown, id: string, value: boolean, space?: Space): TaskPayload[] {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId, inTemplates(space));
    const { tasks, tree } = loadTree(repo);
    const changes = planningChanges(tree, id, !!value);
    // Une série mise au planning y emmène ses occurrences : sa barre est faite des leurs.
    const series = tasks.find(t => t.id === id);
    if (value && series && isSeriesRule(series.recurrence)) {
      tasks.filter(t => t.parentId === id && !t.inPlanning && isOccurrenceMark(t.recurrence)).forEach(t => changes.push({ id: t.id, inPlanning: true }));
    }
    logChanges(workbookId, applyPlanning(repo, tasks, changes, me()));
    const ids = changes.map(c => c.id);
    return repo.findAll().filter(t => ids.indexOf(t.id) >= 0).map(toPayload);
  });
}

export interface DuplicateInput {
  /** Reprendre les sous-tâches de chaque carte. */
  withChildren?: boolean;
  /** Ajouté au titre de chaque copie, dans la langue de l'appli (« (copie) »). */
  suffix?: string;
}

export interface DuplicateResult {
  /** Racines des copies, dans l'ordre des cartes choisies. */
  roots: string[];
  /** Tâches créées, sous-tâches et occurrences comprises. */
  created: number;
  /** Toutes les tâches du projet, rangs des frères décalés compris. */
  tasks: TaskPayload[];
}

/**
 * « Dupliquer » une ou plusieurs cartes (model/templates.ts › duplicateBranch) :
 * chaque copie se range juste après son original, les frères suivants
 * reculent d'un rang. Une série dupliquée recrée ses occurrences. Les
 * porteurs ne reçoivent pas d'e-mail : rien ne leur est confié de nouveau
 * qu'ils n'avaient déjà sur l'original.
 */
export function duplicateTasks(code: unknown, ids: string[], input?: DuplicateInput): DuplicateResult {
  const { workbookId, cal } = editable(code);
  const withChildren = !!(input && input.withChildren);
  const suffix = String((input && input.suffix) || '').slice(0, 40);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const by = me();
    const list = (Array.isArray(ids) ? ids : [ids]).map(id => String(id || ''));
    const roots = duplicateRoots(repo.findAll(), list, withChildren);
    if (!roots.length) throw new Error(list.length > 1 ? 'Aucune de ces tâches ne peut être dupliquée.' : 'Tâche introuvable, ou occurrence d\'une série (duplique plutôt la série).');
    const copies: string[] = [];
    const log: Array<{ taskId: string; change: FieldChange }> = [];
    let count = 0;
    roots.forEach(rootId => {
      const tasks = repo.findAll();
      const original = tasks.find(t => t.id === rootId) as TaskEntity;
      const rank = Number(original.order || 0);
      const later = tasks.filter(t => t.id !== rootId && (t.parentId || '') === (original.parentId || '') && Number(t.order || 0) > rank);
      if (later.length) repo.updateMany(later.map(t => ({ id: t.id, order: Number(t.order || 0) + 1 })));
      const rows = duplicateBranch(tasks, rootId, { withChildren, suffix, order: rank + 1, by, newId: () => shortId('T'), cal });
      const created = repo.insertManyWithId(rows);
      count += created.length;
      copies.push(created[0].id);
      created.forEach(t => log.push({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
      created.filter(t => isSeriesRule(t.recurrence)).forEach(series => {
        const added = applySeries(repo, series, by, cal);
        count += added.filter(l => l.change.field === 'created').length;
        log.push(...added);
      });
    });
    logChanges(workbookId, log);
    return { roots: copies, created: count, tasks: repo.findAll().map(toPayload) };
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
 * La synchro ne réimporte jamais une tâche Google dans le projet d'où elle a
 * été retirée ; si elle existe encore, elle revient dans « À trier », d'où on
 * peut la ranger dans un autre projet.
 */
export function deleteTask(code: unknown, id: string, keepGoogle = false, space?: Space): TaskDeletion {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId, inTemplates(space));
    const { tasks, tree } = loadTree(repo);
    if (!tree.byId.has(id)) throw new Error('Tâche introuvable.');
    const ids = [id].concat(descendants(tree, id).map(d => d.id));
    const by = me();
    repo.updateMany(ids.map(x => ({ id: x, status: 'deleted' as const, updatedBy: by })));
    // « Retirer du projet » laisse les tâches Google en place : la corbeille le relit pour ne pas couper leurs liens.
    logChanges(workbookId, [{ taskId: id, change: { field: 'deleted', before: keepGoogle ? KEPT_GOOGLE : '', after: String(ids.length) } }]);
    if (keepGoogle) return { ids, googleTasksDeleted: 0, googleTasksLeft: [] };
    const google = removeLinkedTasks(tasks.filter(t => ids.indexOf(t.id) >= 0));
    return { ids, googleTasksDeleted: google.deleted, googleTasksLeft: google.left };
  });
}

/**
 * Supprime plusieurs cartes d'un coup, chacune avec sa branche, comme
 * `deleteTask` (une carte déjà dans la branche d'une autre sélectionnée suit
 * sa parente). Chaque carte retirée a sa propre entrée de corbeille.
 */
export function deleteTasks(code: unknown, ids: string[], space?: Space): TaskDeletion & { roots: string[] } {
  const asked = (Array.isArray(ids) ? ids : []).map(String);
  if (asked.length > BULK_MAX) throw new Error(`Trop de cartes à la fois (${BULK_MAX} au plus).`);
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId, inTemplates(space));
    const { tasks, tree } = loadTree(repo);
    asked.forEach(id => { if (!tree.byId.has(id)) throw new Error('Tâche introuvable : rechargez la page.'); });
    const removed = new Set<string>();
    const roots: string[] = [];
    // Les parentes d'abord : leurs sous-tâches sélectionnées partent avec elles.
    asked.slice().sort((a, b) => depthOf(tree, a) - depthOf(tree, b)).forEach(id => {
      if (removed.has(id)) return;
      roots.push(id);
      [id].concat(descendants(tree, id).map(d => d.id)).forEach(x => removed.add(x));
    });
    const all = Array.from(removed);
    const by = me();
    if (all.length) repo.updateMany(all.map(x => ({ id: x, status: 'deleted' as const, updatedBy: by })));
    logChanges(workbookId, roots.map(id => ({ taskId: id, change: { field: 'deleted', before: '', after: String(1 + descendants(tree, id).length) } })));
    const google = removeLinkedTasks(tasks.filter(t => removed.has(t.id)));
    return { ids: all, roots, googleTasksDeleted: google.deleted, googleTasksLeft: google.left };
  });
}

// --- Corbeille ----------------------------------------------------------------

/** Marque, dans l'Activité, d'une suppression qui a laissé les tâches Google liées en place. */
const KEPT_GOOGLE = 'keepGoogle';

/** Cartes supprimées du projet (model/trash.ts), la plus récente en tête. */
export function listTrash(code: unknown): TrashEntry[] {
  const { workbookId } = editable(code);
  return trashEntries(tasksRepo(workbookId).findAll(true));
}

export interface TaskRestore {
  /** IDs revenus : la carte et les sous-tâches supprimées avec elle. */
  ids: string[];
  /** La carte revient à la racine : sa parente a disparu, ou la branche n'y tiendrait plus en profondeur. */
  movedToRoot: boolean;
  /** Cartes dont le lien Google Tasks a été retiré (leur tâche Google avait été supprimée avec elles). */
  unlinked: number;
}

/**
 * Remet une carte de la corbeille, avec les sous-tâches supprimées en même
 * temps qu'elle (pas celles supprimées seules avant). Elle revient sous sa
 * parente si celle-ci existe encore et que la branche y tient, sinon à la
 * racine. Ses tâches Google, supprimées avec elle, ne reviennent pas : le lien
 * des cartes concernées est retiré, et la synchro de leur propriétaire en
 * recrée une dans « MyAssistant » comme pour une nouvelle carte. Après
 * « Retirer du projet », les tâches Google étaient restées : les liens restent.
 */
export function restoreTask(code: unknown, id: string): TaskRestore {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const rows = repo.findAll(true);
    const batch = deletionBatch(rows, String(id || '')) as TaskEntity[];
    if (!batch.length) throw new Error('Carte introuvable dans la corbeille.');
    const root = batch[0];
    const live = rows.filter(t => t.status !== 'deleted');
    const parent = root.parentId ? live.find(t => t.id === root.parentId) : undefined;
    const keepParent = !!parent && fitsUnder(batch, depthFor(live, parent.id));
    const deletion = activityRepo(workbookId).findBy(a => a.taskId === root.id && a.field === 'deleted')
      .sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1))[0];
    const keptGoogle = !!deletion && deletion.before === KEPT_GOOGLE;
    const deleter = root.updatedBy || '';
    const by = me();
    let unlinked = 0;
    repo.updateMany(batch.map(t => {
      const patch: { id: string } & Partial<TaskEntity> = { id: t.id, status: 'active', updatedBy: by };
      if (t.id === root.id && !keepParent) patch.parentId = '';
      if (!keptGoogle && parseGtaskSourceId(t.sourceId) && ownsLinkedTask(t.tasksAccount, deleter)) {
        patch.sourceId = '';
        patch.sourceUrl = '';
        patch.tasksAccount = '';
        unlinked++;
      }
      return patch;
    }));
    logChanges(workbookId, [{ taskId: root.id, change: { field: 'restored', before: '', after: String(batch.length) } }]);
    return { ids: batch.map(t => t.id), movedToRoot: !!root.parentId && !keepParent, unlinked };
  });
}

// --- Activité -----------------------------------------------------------------

export function listActivity(code: unknown, taskId: string): ActivityItem[] {
  const p = openProject(code);
  return sortActivity(activityRepo(p.entry.workbookId).findBy(a => a.taskId === taskId).map(toItem));
}

/** Reports, temps bloqué ou en attente et dernier commentaire par tâche, entre deux instants (onglet « Glissements »). */
export function listSlipFacts(code: unknown, since: string, until: string): Record<string, SlipFacts> {
  const p = openProject(code);
  return slipFacts(activityRepo(p.entry.workbookId).findAll().map(toItem), String(since || ''), String(until || ''), new Date().toISOString());
}

/** Tableau de bord : changements d'état, de dates et de place depuis `since`, pour rejouer le projet à cette date. */
export function listDashboardChanges(code: unknown, since: string): ActivityItem[] {
  const p = openProject(code);
  return changesSince(activityRepo(p.entry.workbookId).findAll().map(toItem), String(since || ''));
}

/** Tableau de bord : dernier commentaire de chaque tâche du projet. */
export function listLastComments(code: unknown): Record<string, LastComment> {
  const p = openProject(code);
  return lastComments(activityRepo(p.entry.workbookId).findAll().map(toItem));
}

export function addComment(code: unknown, taskId: string, text: string, space?: Space): ActivityItem {
  const body = String(text || '').trim();
  if (!body) throw new Error('Le commentaire est vide.');
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    if (!tasksRepo(workbookId, inTemplates(space)).findById(taskId)) throw new Error('Tâche introuvable.');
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
  return withLock(workbookId, () => {
    const repo = activityRepo(workbookId);
    ownComment(repo, id);
    return toItem(repo.update(id, { text: body }));
  });
}

export function deleteComment(code: unknown, id: string): string {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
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
  const { p, ss } = editable(code);
  return withLock(ss.getId(), () => {
    const tags = readTags(ss);
    if (tags.some(t => t.name.toLowerCase() === name.toLowerCase() && t.id !== input.id)) throw new Error(`Le tag « ${name} » existe déjà.`);
    const i = input.id ? tags.findIndex(t => t.id === input.id) : -1;
    const value: Tag = { id: i >= 0 ? tags[i].id : shortId('G'), name, color: String(input.color || '').trim(), gmailLabelId: i >= 0 ? tags[i].gmailLabelId : '' };
    if (i >= 0) tags[i] = value;
    else tags.push(value);
    writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map(t => [t.id, t.name, t.color, t.gmailLabelId]));
    refreshReadme(ss, p.entry);
    return tags;
  });
}

/** Retire le tag de la liste ; les tâches qui le portent le perdent à leur prochaine lecture côté client. */
export function deleteTag(code: unknown, id: string): Tag[] {
  const { p, ss } = editable(code);
  return withLock(ss.getId(), () => {
    const tags = readTags(ss).filter(t => t.id !== id);
    writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map(t => [t.id, t.name, t.color, t.gmailLabelId]));
    refreshReadme(ss, p.entry);
    return tags;
  });
}

// --- Modèles (D-034, tranche 3) ---------------------------------------------------

export interface TemplateInfo {
  id: string;
  title: string;
  /** Tâches de la branche, racine comprise. */
  count: number;
  /** Premier jour daté du modèle, '' sans date : sert d'ancre au décalage. */
  start: string;
  /** Tâche racine du modèle : pré-remplit le formulaire de nouvelle carte. */
  task: TaskPayload;
}

function templateInfos(rows: TaskEntity[]): TemplateInfo[] {
  return rows.filter(t => !t.parentId)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map(t => {
      const branch = branchOf(rows, t.id);
      return { id: t.id, title: t.title, count: branch.length, start: branchStart(branch), task: toPayload(t) };
    });
}

export function listTemplates(code: unknown): TemplateInfo[] {
  return templateInfos(tasksRepo(openProject(code).entry.workbookId).findTemplates());
}

/** Copie une tâche et sa branche en modèle ; la tâche reste où elle est. */
export function saveAsTemplate(code: unknown, taskId: string): TemplateInfo[] {
  const { workbookId, cal } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const branch = branchOf(repo.findAll(), String(taskId || ''));
    if (!branch.length) throw new Error('Tâche introuvable.');
    const templates = repo.findTemplates();
    const by = me();
    repo.insertManyWithId(copyBranch(branch, {
      parentId: '', template: true, order: templates.filter(t => !t.parentId).length, by, newId: () => shortId('T'), cal
    }));
    return templateInfos(repo.findTemplates());
  });
}

/**
 * Remplace le contenu d'un modèle par une copie de la carte et de sa branche
 * (« Remplacer un modèle existant », à la ClickUp) : le modèle garde son nom
 * et sa place dans la liste, l'ancienne branche est retirée. Les cartes déjà créées
 * depuis lui ne changent pas.
 */
export function replaceTemplate(code: unknown, templateId: string, taskId: string): TemplateInfo[] {
  const { workbookId, cal } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const old = branchOf(repo.findTemplates(), String(templateId || ''));
    if (!old.length || old[0].parentId) throw new Error('Modèle introuvable.');
    const branch = branchOf(repo.findAll(), String(taskId || ''));
    if (!branch.length) throw new Error('Tâche introuvable.');
    const by = me();
    repo.updateMany(old.map(t => ({ id: t.id, status: 'deleted' as const, updatedBy: by })));
    const rows = copyBranch(branch, { parentId: '', template: true, order: Number(old[0].order || 0), by, newId: () => shortId('T'), cal });
    rows[0].title = old[0].title;
    repo.insertManyWithId(rows);
    return templateInfos(repo.findTemplates());
  });
}

/**
 * Ajoute sous une carte existante les sous-tâches d'un modèle (« Appliquer un
 * modèle », à la ClickUp), dates décalées pour commencer au début (ou à
 * l'échéance) de la carte, sinon aujourd'hui. La carte elle-même ne change
 * pas, sauf « Au planning » si la branche ajoutée y est. Renvoie les tâches
 * créées et celles mises au planning.
 */
export function applyTemplate(code: unknown, templateId: string, taskId: string): TaskPayload[] {
  const { workbookId, cal } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const branch = branchOf(repo.findTemplates(), String(templateId || ''));
    if (!branch.length || branch[0].parentId) throw new Error('Modèle introuvable.');
    if (branch.length < 2) throw new Error('Ce modèle n\'a pas de sous-tâches à ajouter.');
    const { tasks, tree } = loadTree(repo);
    const target = tree.byId.get(String(taskId || ''));
    if (!target) throw new Error('Tâche introuvable.');
    if (depthOf(tree, target.id) + childrenHeight(branch) > MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : les sous-tâches de ce modèle ne tiennent pas sous cette carte.`);
    const host = tasks.find(t => t.id === target.id) as TaskEntity;
    const start = branchStart(branch) ? host.start || host.due || today() : '';
    const by = me();
    const created = repo.insertManyWithId(copyChildren(branch, {
      parentId: target.id, template: false, order: (tree.children.get(target.id) || []).length, by, newId: () => shortId('T'), cal, start
    }));
    const log = created.map(t => ({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
    if (created.some(t => t.parentId === target.id && t.inPlanning)) {
      const after = buildTree(tasks.concat(created).map(t => toNode(toPayload(t))));
      log.push(...applyPlanning(repo, tasks, planningChanges(after, target.id, true), by));
    }
    logChanges(workbookId, log);
    const ids = new Set(created.map(t => t.id).concat(log.filter(l => l.change.field === 'inPlanning').map(l => l.taskId)));
    return repo.findAll().filter(t => ids.has(t.id)).map(toPayload);
  });
}

/**
 * Crée un modèle d'une seule tâche directement depuis le formulaire de
 * nouvelle carte, sans passer par une carte du projet.
 */
export function createTemplate(code: unknown, input: TaskInput): TemplateInfo[] {
  const { workbookId, ss } = editable(code);
  const title = String((input && input.title) || '').trim();
  if (!title) throw new Error('Titre obligatoire.');
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const templates = repo.findTemplates();
    const patch = inputToPatch({ state: 'Not started', priority: '', ...input, title });
    Object.assign(patch, fieldsPatch(input, undefined, () => readFields(ss)));
    const by = me();
    repo.insertManyWithId([{
      ...(patch as TaskEntity),
      id: shortId('T'),
      parentId: '',
      state: 'Not started',
      progress: null,
      inPlanning: !!input.inPlanning,
      tags: patch.tags || [],
      order: templates.filter(t => !t.parentId).length,
      dependencies: [],
      recurrence: null,
      template: true,
      createdBy: by,
      updatedBy: by,
      status: 'active'
    } as NewTaskRow]);
    return templateInfos(repo.findTemplates());
  });
}

export interface FromTemplateInput {
  /** Parent de la nouvelle branche ('' = racine). */
  parentId?: string;
  /** Premier jour de la nouvelle branche ; vide = dates du modèle. */
  start?: string;
}

/** Crée dans le projet une copie du modèle, sous le parent choisi ; renvoie les tâches créées et celles mises au planning. */
export function createFromTemplate(code: unknown, templateId: string, input: FromTemplateInput): TaskPayload[] {
  const { workbookId, cal } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const branch = branchOf(repo.findTemplates(), String(templateId || ''));
    if (!branch.length || branch[0].parentId) throw new Error('Modèle introuvable.');
    const { tasks, tree } = loadTree(repo);
    const parentId = String((input && input.parentId) || '').trim();
    if (parentId && !tree.byId.get(parentId)) throw new Error('Tâche parente introuvable.');
    if (!fitsUnder(branch, parentId ? depthOf(tree, parentId) : 0)) throw new Error(`${MAX_DEPTH} niveaux au plus : ce modèle ne tient pas sous cette tâche.`);
    const start = normalizeDueDate((input && input.start) || '');
    const by = me();
    const siblings = parentId ? tree.children.get(parentId) || [] : tree.roots;
    const created = repo.insertManyWithId(copyBranch(branch, {
      parentId, template: false, order: siblings.length, by, newId: () => shortId('T'), cal,
      start: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : ''
    }));
    const log = created.map(t => ({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
    if (parentId && created[0].inPlanning) {
      const after = buildTree(tasks.concat(created).map(t => toNode(toPayload(t))));
      log.push(...applyPlanning(repo, tasks, planningChanges(after, parentId, true), by));
    }
    logChanges(workbookId, log);
    const ids = new Set(created.map(t => t.id).concat(log.filter(l => l.change.field === 'inPlanning').map(l => l.taskId)));
    // La racine de la copie d'abord : le formulaire lui applique ensuite ses retouches.
    const rootId = created[0].id;
    return repo.findAll().filter(t => ids.has(t.id)).sort((a, b) => Number(b.id === rootId) - Number(a.id === rootId)).map(toPayload);
  });
}

/** Retire un modèle et sa branche (suppression logique, comme une tâche). */
export function deleteTemplate(code: unknown, templateId: string): TemplateInfo[] {
  const { workbookId } = editable(code);
  return withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const branch = branchOf(repo.findTemplates(), String(templateId || ''));
    if (!branch.length) throw new Error('Modèle introuvable.');
    repo.updateMany(branch.map(t => ({ id: t.id, status: 'deleted' as const, updatedBy: me() })));
    return templateInfos(repo.findTemplates());
  });
}

// --- Importer › Depuis un compte rendu (model/import-list.ts) ---------------------

/** Porteur lu dans le texte collé, rapproché des personnes connues. */
export interface ImportOwner {
  name: string;
  email: string;
  /** La personne a accès au projet (membre, utilisateur ou lecteur du domaine). */
  member: boolean;
}

export interface ImportPreviewItem {
  kind: ImportKind;
  title: string;
  description: string;
  owners: ImportOwner[];
  tags: Array<{ name: string; known: boolean }>;
  due: string;
  priority: string;
  /** Décision devinée d'après ses mots : proposée décochée. */
  guessed: boolean;
  /** Titre d'une carte existante qui lui ressemble : proposée décochée. */
  duplicate: string;
  checked: boolean;
}

export interface ImportPreview {
  items: ImportPreviewItem[];
  /** Titre du modèle utilisé pour les décisions et les risques ('' sans modèle). */
  templates: Record<TaggedKind, string>;
  /** Tag ajouté aux décisions et aux risques ; `exists` faux : il sera créé. */
  kindTags: Record<TaggedKind, { name: string; exists: boolean }>;
}

function kindTemplates(repo: TaskRepository): Partial<Record<TaggedKind, TaskEntity>> {
  const roots = repo.findTemplates().filter(t => !t.parentId).sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const out: Partial<Record<TaggedKind, TaskEntity>> = {};
  TAGGED_KINDS.forEach(kind => {
    const hit = roots.find(t => isKindTemplate(kind, t.title));
    if (hit) out[kind] = hit;
  });
  return out;
}

/**
 * Rapproche un nom des personnes connues : utilisateurs, porteurs déjà vus
 * dans le projet, puis l'annuaire (seulement s'il n'y a qu'une réponse sûre).
 * Sans réponse : le nom seul. Au-delà de `maxSearches` noms inconnus,
 * l'annuaire n'est plus interrogé (un gros planning ne doit pas épuiser le temps d'exécution).
 */
function peopleResolver(p: OpenedProject, tasks: TaskEntity[], maxSearches = 60): (name: string) => OwnerPerson {
  const known = new Map<string, OwnerPerson>();
  tasks.forEach(t => ownersOf(t).forEach(o => { if (o.email) known.set(ownerNameKey(o.name), o); }));
  p.users.forEach(u => { if (u.email && u.name) known.set(ownerNameKey(u.name), { name: u.name, email: u.email }); });
  const resolved = new Map<string, OwnerPerson>();
  let searches = 0;
  return (name: string): OwnerPerson => {
    const key = ownerNameKey(name);
    if (resolved.has(key)) return resolved.get(key) as OwnerPerson;
    let person: OwnerPerson | null = known.get(key) || null;
    if (!person && searches < maxSearches) {
      searches++;
      const found = searchDirectory(name);
      person = found.error ? null : pickDirectoryMatch(name, found.people);
    }
    const out = person || { name, email: '' };
    resolved.set(key, out);
    return out;
  };
}

/**
 * Aperçu de l'import : le texte lu ligne à ligne, chaque porteur rapproché
 * des utilisateurs, des porteurs déjà vus dans le projet, puis de l'annuaire
 * (seulement s'il n'y a qu'une réponse sûre), sans rien écrire.
 */
export function previewImport(code: unknown, text: string): ImportPreview {
  const { p, workbookId, ss } = editable(code);
  const lines = parseImportText(String(text || ''));
  const repo = tasksRepo(workbookId);
  const tasks = repo.findAll();
  const resolve = peopleResolver(p, tasks);
  const tagNames = readTags(ss).map(t => t.name);
  const tagKey = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const titles = tasks.filter(t => !isDone(t.state)).map(t => t.title);
  const templates = kindTemplates(repo);
  return {
    templates: { decision: templates.decision ? templates.decision.title : '', risk: templates.risk ? templates.risk.title : '' },
    kindTags: { decision: kindTagName('decision', tagNames), risk: kindTagName('risk', tagNames) },
    items: lines.map(l => {
      const duplicate = duplicateOf(l.title, titles);
      return {
        kind: l.kind, title: l.title, description: l.description, due: l.due, priority: l.priority, guessed: l.guessed, duplicate,
        checked: !l.guessed && !duplicate,
        owners: l.ownerNames.map(resolve).map(o => ({
          name: o.name, email: o.email, member: !!o.email && projectRoleOf(o.email, p.users, p.members, p.domainRead) !== 'none'
        })),
        tags: l.tags.map(name => {
          const hit = tagNames.find(t => tagKey(t) === tagKey(name));
          return { name: hit || name, known: !!hit };
        })
      };
    })
  };
}

export interface ImportInput {
  /** Carte sous laquelle créer les éléments ('' = racine). */
  parentId?: string;
  /** « Comité réseau du 03/11/2026 » : Origine de chaque carte. */
  source?: string;
  sourceUrl?: string;
  items: ImportItem[];
}

export interface ImportResult {
  /** Cartes créées, puis celles mises au planning par leur arrivée. */
  tasks: TaskPayload[];
  created: number;
  notified?: string[];
  unnotified?: string[];
  mailAuthError?: string;
}

/** Crée en une fois les éléments cochés de l'aperçu ; les porteurs sont prévenus comme pour une nouvelle carte. */
export function importTasks(code: unknown, input: ImportInput): ImportResult {
  const { p, workbookId, ss, cal } = editable(code);
  const items = (input && Array.isArray(input.items) ? input.items : []).slice(0, 100);
  if (!items.length) throw new Error('Rien à importer : coche au moins une ligne.');
  const sourceUrl = String((input && input.sourceUrl) || '').trim();
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) throw new Error('Le lien du compte rendu doit commencer par https://');
  const source = String((input && input.source) || '').trim().slice(0, 200);
  const created = withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const { tasks, tree } = loadTree(repo);
    const parentId = String((input && input.parentId) || '').trim();
    const parent = parentId ? tree.byId.get(parentId) : undefined;
    if (parentId && !parent) throw new Error('Tâche parente introuvable.');
    if (parent && depthOf(tree, parent.id) >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : « ${parent.title} » ne peut plus avoir de sous-tâches.`);
    const by = me();
    // Décisions et risques portent le tag de leur type, créé au besoin : le tableau de bord les suit par tag.
    const tags = readTags(ss);
    const kindTags: Partial<Record<TaggedKind, string>> = {};
    let added = false;
    TAGGED_KINDS.filter(kind => items.some(i => i.kind === kind)).forEach(kind => {
      const tag = kindTagName(kind, tags.map(t => t.name));
      if (!tag.exists) {
        tags.push({ id: shortId('G'), name: tag.name, color: '', gmailLabelId: '' });
        added = true;
      }
      kindTags[kind] = tag.name;
    });
    if (added) {
      writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map(t => [t.id, t.name, t.color, t.gmailLabelId]));
      refreshReadme(ss, p.entry);
    }
    const rows = repo.insertManyWithId(importRows(items, {
      parentId, order: (parentId ? tree.children.get(parentId) || [] : tree.roots).length, inPlanning: defaultInPlanning('kanban', parent),
      source, sourceUrl, knownTags: tags.map(t => t.name), templates: kindTemplates(repo), kindTags, by, newId: () => shortId('T'), cal
    }));
    const log = rows.map(t => ({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
    if (source) rows.forEach(t => log.push({ taskId: t.id, change: { field: 'imported', before: '', after: source } }));
    if (parent && rows.some(t => t.inPlanning)) {
      const after = buildTree(tasks.concat(rows).map(t => toNode(toPayload(t))));
      log.push(...applyPlanning(repo, tasks, planningChanges(after, parent.id, true), by));
    }
    logChanges(workbookId, log);
    const ids = new Set(rows.map(t => t.id).concat(log.filter(l => l.change.field === 'inPlanning').map(l => l.taskId)));
    return { rows, tasks: repo.findAll().filter(t => ids.has(t.id)).map(toPayload) };
  });
  const res: ImportResult = { tasks: created.tasks, created: created.rows.length };
  // Hors du verrou : un e-mail par carte confiée, comme à la création une par une.
  const mails: OwnerMails = { sent: [], unsent: [] };
  created.rows.forEach(row => {
    if (mails.authError) return;
    const m = notifyNewOwners(p, [], row);
    m.sent.forEach(n => { if (mails.sent.indexOf(n) < 0) mails.sent.push(n); });
    if (m.authError) {
      mails.authError = m.authError;
      mails.unsent = m.unsent;
    }
  });
  reportMails(res, mails);
  return res;
}

// --- Importer › Depuis un fichier de planning (model/plan-import.ts) ---------------

export interface PlanPreviewPerson {
  name: string;
  email: string;
  /** La personne a accès au projet. */
  member: boolean;
}

export interface PlanPreview {
  /** Nom du projet dans le fichier. */
  name: string;
  tasks: number;
  parents: number;
  milestones: number;
  links: number;
  done: number;
  /** Premier et dernier jour du planning lu. */
  start: string;
  end: string;
  skipped: number;
  customFields: boolean;
  warnings: PlanWarnings;
  people: PlanPreviewPerson[];
  /** Premières lignes, pour vérifier l'arborescence. */
  sample: Array<{ depth: number; title: string; start: string; end: string; milestone: boolean; parent: boolean }>;
}

export interface PlanImportInput {
  text: string;
  /** Nom du fichier, repris dans l'Origine des cartes et le nom de la version figée. */
  fileName?: string;
  parentId?: string;
  /** Figer une version du planning juste après l'import. */
  freeze?: boolean;
}

export interface PlanImportResult {
  created: number;
  /** Nom de la version figée, '' si aucune. */
  version: string;
}

/** Lit le fichier et prépare les lignes sous le parent choisi, sans rien écrire. */
function preparePlan(p: OpenedProject, tasks: TaskEntity[], text: string, parentId: string, source: string, newId: () => string) {
  const plan = readPlanFile(String(text || ''));
  const tree = buildTree(tasks.map(t => toNode(toPayload(t))));
  const parent = parentId ? tree.byId.get(parentId) : undefined;
  if (parentId && !parent) throw new Error('Tâche parente introuvable.');
  const parentDepth = parent ? depthOf(tree, parent.id) : 0;
  if (parentDepth >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : « ${parent ? parent.title : ''} » ne peut plus avoir de sous-tâches.`);
  const resolve = peopleResolver(p, tasks);
  const people = new Map<string, OwnerPerson>();
  planPeople(plan).forEach(person => people.set(ownerNameKey(person.name), person.email ? person : resolve(person.name)));
  const order = (parentId ? tree.children.get(parentId) || [] : tree.roots).length;
  const out = planRows(plan, { parentId, parentDepth, order, people, source, by: me(), newId });
  return { plan, people, parent, ...out };
}

export function previewPlanImport(code: unknown, text: string, parentId?: string): PlanPreview {
  const { p, workbookId } = editable(code);
  const tasks = tasksRepo(workbookId).findAll();
  let n = 0;
  const { plan, people, rows, warnings } = preparePlan(p, tasks, text, String(parentId || ''), '', () => 'N-' + (++n));
  const parentIds = new Set(rows.map(r => r.parentId));
  const depth = new Map<string, number>();
  rows.forEach(r => depth.set(r.id, (depth.get(r.parentId) || 0) + 1));
  const days = rows.flatMap(r => [r.start, r.end]).filter(Boolean).sort();
  return {
    name: plan.name,
    tasks: rows.length,
    parents: rows.filter(r => parentIds.has(r.id)).length,
    milestones: rows.filter(r => r.milestone).length,
    links: rows.reduce((s, r) => s + r.dependencies.length, 0),
    done: rows.filter(r => isDone(r.state)).length,
    start: days[0] || '',
    end: days[days.length - 1] || '',
    skipped: plan.skipped,
    customFields: plan.customFields,
    warnings,
    people: Array.from(people.values()).map(o => ({
      name: o.name, email: o.email, member: !!o.email && projectRoleOf(o.email, p.users, p.members, p.domainRead) !== 'none'
    })),
    sample: rows.slice(0, 60).map(r => ({ depth: depth.get(r.id) || 1, title: r.title, start: r.start, end: r.end, milestone: r.milestone, parent: parentIds.has(r.id) }))
  };
}

/**
 * Crée d'un coup les tâches du fichier. Personne n'est prévenu par e-mail :
 * un planning entier enverrait des dizaines de messages. La version figée
 * garde le planning tel qu'il est arrivé, pour mesurer les glissements ensuite.
 */
export function importPlan(code: unknown, input: PlanImportInput): PlanImportResult {
  const { p, workbookId } = editable(code);
  const fileName = String((input && input.fileName) || '').trim().slice(0, 120);
  const source = (fileName ? 'Import ' + fileName : 'Import') + ' — ' + today();
  const created = withLock(workbookId, () => {
    const repo = tasksRepo(workbookId);
    const { tasks } = loadTree(repo);
    const parentId = String((input && input.parentId) || '').trim();
    const { rows: prepared, parent } = preparePlan(p, tasks, input && input.text, parentId, source, () => shortId('T'));
    const rows = repo.insertManyWithId(prepared);
    const by = me();
    const log = rows.map(t => ({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
    rows.filter(t => t.parentId === parentId).forEach(t => log.push({ taskId: t.id, change: { field: 'imported', before: '', after: source } }));
    if (parent && rows.some(t => t.inPlanning && t.parentId === parentId)) {
      const after = buildTree(tasks.concat(rows).map(t => toNode(toPayload(t))));
      log.push(...applyPlanning(repo, tasks, planningChanges(after, parent.id, true), by));
    }
    logChanges(workbookId, log);
    return rows;
  });
  let version = '';
  if (input && input.freeze && created.some(t => t.inPlanning)) {
    version = freezeVersion(code, { name: (fileName || 'Import') + ' — ' + today(), note: source }).name;
  }
  return { created: created.length, version };
}
