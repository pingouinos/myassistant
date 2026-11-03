/**
 * Synchronisation Google Tasks de la personne connectée (DECISIONS.md D-023,
 * D-030) : lecture de ses listes, application du plan calculé par
 * model/gtasks.ts dans chaque projet où elle peut écrire, déclencheur
 * automatique à elle. Les appels à Google se font hors du verrou du script,
 * partagé par tous les utilisateurs ; chaque projet est écrit sous verrou.
 * Les tâches d'autres listes attendent dans « À trier » (un seul tri, dans
 * l'app) et celles de la personne partent dans sa liste « MyAssistant ».
 */

import { canEdit } from '../model/access';
import { DONE, TaskEntity, TaskPayload, isDone, ownersOf, toPayload } from '../model/task';
import {
  GoogleTaskLite, LinkedTaskLite, ListMatches, PushRow, attachableLink, gtaskDueDate, gtaskSourceId, importedTask, inboxTasks, matchLists,
  ownsLinkedTask, parseGtaskSourceId, planProjectSync, planPush, ProjectSyncPlan
} from '../model/gtasks';
import { MAX_DEPTH, TaskNode, buildTree, depthOf } from '../model/tree';
import { beyondPushHorizon, isOccurrenceMark } from '../model/recurrence';
import { OpenedProject, SessionInfo, openProject, session } from './workspace';
import { withLock } from './sheets';
import { addComment, loadTree, logChanges, notifyWatchers, tasksRepo, today } from './tasks';
import {
  createTaskList, insertGoogleTask, patchGoogleTask, readListTasks, readTaskLists, removeGoogleTask, setGoogleDone, tasksAccount
} from './google-tasks';

export const TASKS_TRIGGER_HANDLER = 'onGoogleTasksTimer';
const AUTO_SYNC_MINUTES = 30;
/** Intervalle du déclencheur posé : un déclencheur d'un autre intervalle (15 min avant) est reposé à son passage suivant. */
const TRIGGER_MINUTES_KEY = 'GTASKS_TRIGGER_MINUTES';

/**
 * Heures où la synchro automatique travaille : du lundi au vendredi, de 7 h à
 * 20 h, au fuseau du script. Hors de ces heures, le déclencheur s'arrête aussitôt.
 */
export function inSyncHours(weekday: number, hour: number): boolean {
  return weekday >= 1 && weekday <= 5 && hour >= 7 && hour < 20;
}

/** Liste Google où l'app pousse les tâches de chacun. */
export const OUT_LIST_TITLE = 'MyAssistant';
const OUT_LIST_KEY = 'GTASKS_OUT_LIST';
const DISMISSED_KEY = 'GTASKS_DISMISSED';
const MAX_DISMISSED = 500;
/** Au plus ce nombre de créations par passage (limite de durée d'Apps Script) ; la suite au passage suivant. */
const MAX_PUSH_PER_RUN = 100;

export interface ProjectSyncResult {
  code: string;
  name: string;
  /** Listes Google rangées dans ce projet. */
  lists: string[];
  created: number;
  closedInApp: number;
  reopenedInApp: number;
  closedInGoogle: number;
  reopenedInGoogle: number;
  /** Tâches créées ou mises à jour dans la liste « MyAssistant ». */
  pushed: number;
  updatedInGoogle: number;
}

export interface TasksSyncResult {
  account: string;
  projects: ProjectSyncResult[];
  /** Listes qui ne correspondent à aucun projet modifiable : ignorées. */
  ignoredLists: string[];
  /** Listes qui correspondent à plusieurs projets : ignorées. */
  ambiguousLists: string[];
  /** Totaux, tous projets confondus. */
  created: number;
  closedInApp: number;
  reopenedInApp: number;
  closedInGoogle: number;
  reopenedInGoogle: number;
  pushed: number;
  updatedInGoogle: number;
  /** Tâches Google qui attendent un projet. */
  inbox: number;
  /** Ce qui attend dans « À trier », pour l'afficher sans relire les listes. */
  inboxDetail: Inbox;
  /** Tâches importées d'office par ce passage (listes au nom d'un projet), qu'on peut retirer aussitôt. */
  imported: Array<{ code: string; projectName: string; id: string; title: string }>;
  /** Ce qui a échoué sans arrêter la synchro (projet illisible, refus de Google). */
  errors: string[];
}

const lite = (t: TaskEntity): LinkedTaskLite => ({
  id: t.id,
  sourceId: t.sourceId || '',
  done: isDone(t.state),
  updatedAt: t.updatedAt,
  sourceUrl: t.sourceUrl || '',
  deleted: t.status === 'deleted',
  tasksAccount: t.tasksAccount || ''
});

const STATE_OPEN = 'Not started';

interface SyncContext {
  account: string;
  /** Projets où la personne peut écrire. */
  opened: OpenedProject[];
  lists: Array<{ id: string; title: string }>;
  matches: ListMatches;
  /** Tâches Google ouvertes et terminées, toutes listes confondues. */
  google: GoogleTaskLite[];
  rowsByCode: Record<string, TaskEntity[]>;
  errors: string[];
}

const NO_EDITABLE_PROJECT = 'Google Tasks est réservé aux éditeurs : tu n\'es éditeur d\'aucun projet.';

/** Un lecteur de tous ses projets n'a rien à synchroniser ni à ranger : la synchro lui est fermée. */
function hasEditableProject(s: SessionInfo): boolean {
  return s.projects.some(p => canEdit(p.role));
}

function editorSession(): SessionInfo {
  const s = session();
  if (s.setupError) throw new Error(s.setupError);
  if (!hasEditableProject(s)) throw new Error(NO_EDITABLE_PROJECT);
  return s;
}

/** `openOnly` : « À trier » n'a besoin que des tâches ouvertes. */
function loadContext(openOnly = false): SyncContext {
  const account = tasksAccount();
  const s = editorSession();
  const errors: string[] = [];

  // Projets où la personne peut écrire, rôle revérifié à l'ouverture (le cache de session peut dater).
  const opened: OpenedProject[] = [];
  s.projects.filter(p => canEdit(p.role)).forEach(p => {
    try {
      const project = openProject(p.code);
      if (canEdit(project.role)) opened.push(project);
    } catch (e) {
      errors.push(`${p.name} : ${(e as Error).message}`);
    }
  });

  const lists = readTaskLists();
  const matches = matchLists(lists, opened.map(p => ({ code: p.entry.code, name: p.entry.name })));
  const rowsByCode: Record<string, TaskEntity[]> = {};
  // Listes dont l'état terminé compte : celles d'un projet et celles des tâches déjà liées à ce compte.
  const full: Record<string, boolean> = {};
  Object.keys(matches.byList).forEach(id => { full[id] = true; });
  opened.forEach(p => {
    const rows = tasksRepo(p.entry.workbookId).findAll(true);
    rowsByCode[p.entry.code] = rows;
    rows.forEach(r => {
      const link = parseGtaskSourceId(r.sourceId);
      if (link && r.status !== 'deleted' && ownsLinkedTask(r.tasksAccount, account)) full[link.listId] = true;
    });
  });

  // Toutes les listes, les autres sans leurs tâches terminées : seules leurs tâches ouvertes attendent « À trier ».
  const google: GoogleTaskLite[] = [];
  lists.forEach(l => {
    try {
      google.push(...readListTasks(l, openOnly || !full[l.id]));
    } catch (e) {
      errors.push(`Liste « ${l.title} » : ${(e as Error).message}`);
    }
  });
  return { account, opened, lists, matches, google, rowsByCode, errors };
}

/** `sourceId` des lignes des projets (sauf `except`) ; `which` : toutes, seulement les actives ou seulement les supprimées. */
function knownSourceIds(rowsByCode: Record<string, TaskEntity[]>, except = '', which: 'all' | 'active' | 'deleted' = 'all'): Set<string> {
  const out = new Set<string>();
  Object.keys(rowsByCode).filter(c => c !== except).forEach(c => rowsByCode[c].forEach(r => {
    if (!r.sourceId) return;
    if (which === 'active' && r.status === 'deleted') return;
    if (which === 'deleted' && r.status !== 'deleted') return;
    out.add(r.sourceId);
  }));
  return out;
}

function userProps(): GoogleAppsScript.Properties.Properties {
  return PropertiesService.getUserProperties();
}

function dismissedIds(): Set<string> {
  try {
    return new Set<string>(JSON.parse(userProps().getProperty(DISMISSED_KEY) || '[]'));
  } catch {
    return new Set<string>();
  }
}

/** Liste « MyAssistant » de la personne : retrouvée par son identifiant (elle a pu être renommée), sinon par son titre, sinon créée. */
function outList(lists: Array<{ id: string; title: string }>, create: boolean): { id: string; title: string } | null {
  const saved = userProps().getProperty(OUT_LIST_KEY) || '';
  let list = lists.find(l => l.id === saved) || lists.find(l => l.title.trim().toLowerCase() === OUT_LIST_TITLE.toLowerCase()) || null;
  if (!list && create) {
    list = createTaskList(OUT_LIST_TITLE);
    lists.push(list);
  }
  if (list && list.id !== saved) userProps().setProperty(OUT_LIST_KEY, list.id);
  return list;
}

function pushRows(rows: TaskEntity[], account: string, day: string): PushRow[] {
  const parents = new Set<string>();
  rows.forEach(r => { if (r.status !== 'deleted' && r.parentId) parents.add(r.parentId); });
  return rows.map(r => ({
    id: r.id,
    title: r.title || '',
    description: r.description || '',
    due: toPayload(r).due,
    done: isDone(r.state),
    deleted: r.status === 'deleted',
    sourceId: r.sourceId || '',
    tasksAccount: r.tasksAccount || '',
    mine: ownersOf(r).some(o => String(o.email || '').trim().toLowerCase() === account),
    hasChildren: parents.has(r.id),
    later: isOccurrenceMark(r.recurrence) && beyondPushHorizon(toPayload(r).due, day)
  }));
}

/** Le plan touche-t-il au classeur ? Sinon la synchro ne prend pas le verrou du projet. */
const writesRows = (plan: ProjectSyncPlan): boolean =>
  plan.toCreate.length + plan.appUpdates.length + plan.urlUpdates.length + plan.accountUpdates.length > 0;

export function syncGoogleTasks(): TasksSyncResult {
  const { account, opened, lists, matches, google, rowsByCode, errors } = loadContext();
  // La liste « MyAssistant » n'est créée que s'il y a quelque chose à y mettre.
  let out = outList(lists, false);
  const outListId = () => (out ? out.id : '');
  let pushBudget = MAX_PUSH_PER_RUN;
  const taken = (except: string): Set<string> => knownSourceIds(rowsByCode, except);

  const results: ProjectSyncResult[] = [];
  const imported: TasksSyncResult['imported'] = [];
  opened.forEach(p => {
    const code = p.entry.code;
    const result: ProjectSyncResult = {
      code, name: p.entry.name, lists: matches.matched.filter(m => m.code === code).map(m => m.listTitle),
      created: 0, closedInApp: 0, reopenedInApp: 0, closedInGoogle: 0, reopenedInGoogle: 0, pushed: 0, updatedInGoogle: 0
    };
    const user = p.users.find(u => u.email === account);
    const owner = { name: (user && user.name) || account, email: account };
    let googleUpdates: Array<{ listId: string; taskId: string; done: boolean }> = [];
    let closedRows: TaskEntity[] = [];
    const planFor = (rows: TaskEntity[]) =>
      planProjectSync({ projectCode: code, account, tasks: google, byList: matches.byList, rows: rows.map(lite), elsewhere: taken(code), outListId: outListId() });
    try {
      // Le plus souvent il n'y a rien à écrire : calculé sur les lignes déjà lues, sans prendre le verrou du projet.
      const preview = planFor(rowsByCode[code] || []);
      if (!writesRows(preview)) googleUpdates = preview.googleUpdates;
      else withLock(p.entry.workbookId, () => {
        const repo = tasksRepo(p.entry.workbookId);
        const rows = repo.findAll(true);
        const plan = planFor(rows);
        const log: Array<{ taskId: string; change: { field: string; before: string; after: string } }> = [];

        const roots = rows.filter(r => r.status !== 'deleted' && !r.parentId).length;
        const created = repo.insertMany(plan.toCreate.map((t, i) => importedTask(t, owner, roots + i)));
        created.forEach(t => log.push({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));

        const patches: Record<string, { id: string } & Partial<TaskEntity>> = {};
        const patchOf = (id: string) => (patches[id] = patches[id] || { id, updatedBy: account });
        plan.appUpdates.forEach(u => {
          const before = rows.find(r => r.id === u.id) as TaskEntity;
          const state = u.done ? DONE : STATE_OPEN;
          patchOf(u.id).state = state;
          log.push({ taskId: u.id, change: { field: 'state', before: before.state || '', after: state } });
        });
        plan.urlUpdates.forEach(u => { patchOf(u.id).sourceUrl = u.sourceUrl; });
        plan.accountUpdates.forEach(id => { patchOf(id).tasksAccount = account; });
        const list = Object.keys(patches).map(id => patches[id]);
        if (list.length) repo.updateMany(list);

        const closed = plan.appUpdates.filter(u => u.done).map(u => u.id);
        closedRows = rows.filter(r => closed.indexOf(r.id) >= 0 && r.status !== 'deleted' && !isDone(r.state));
        logChanges(p.entry.workbookId, log);

        // Les sourceId pris ici ne peuvent plus être importés dans un autre projet.
        rowsByCode[code] = rows.concat(created);
        googleUpdates = plan.googleUpdates;
        result.created = created.length;
        created.forEach(t => imported.push({ code, projectName: p.entry.name, id: t.id, title: t.title }));
        result.closedInApp = closed.length;
        result.reopenedInApp = plan.appUpdates.length - closed.length;
      });
    } catch (e) {
      errors.push(`${p.entry.name} : ${(e as Error).message}`);
    }
    // Cochée dans Google Tasks : les observateurs sont prévenus depuis le compte qui synchronise, sans réclamer l'autorisation.
    if (closedRows.length) {
      try {
        notifyWatchers(p, closedRows, true);
      } catch (e) {
        console.warn(`${p.entry.name} : observateurs non prévenus (${(e as Error).message})`);
      }
    }
    googleUpdates.forEach(u => {
      try {
        setGoogleDone(u.listId, u.taskId, u.done);
        if (u.done) result.closedInGoogle++;
        else result.reopenedInGoogle++;
      } catch (e) {
        errors.push(`${p.entry.name} : tâche Google non mise à jour (${(e as Error).message})`);
      }
    });
    pushProject(p, result);
    results.push(result);
  });

  /** Vers la liste « MyAssistant » : nouvelles tâches de la personne, puis titre et échéance de celles déjà poussées. */
  function pushProject(p: OpenedProject, result: ProjectSyncResult): void {
    const code = p.entry.code;
    const rows = rowsByCode[code] || [];
    const plan = planPush({ code, account, outListId: outListId(), rows: pushRows(rows, account, today()), tasks: google });
    if (!plan.toInsert.length && !plan.toPatch.length) return;
    if (!out && plan.toInsert.length) {
      try {
        out = outList(lists, true);
      } catch (e) {
        errors.push(`Liste « ${OUT_LIST_TITLE} » non créée (${(e as Error).message})`);
        return;
      }
    }
    const listId = outListId();
    plan.toPatch.forEach(u => {
      try {
        patchGoogleTask(u.listId, u.taskId, u);
        result.updatedInGoogle++;
      } catch (e) {
        errors.push(`${p.entry.name} : tâche Google non mise à jour (${(e as Error).message})`);
      }
    });
    const linked: Array<{ id: string; sourceId: string }> = [];
    plan.toInsert.slice(0, Math.max(pushBudget, 0)).forEach(t => {
      try {
        const created = insertGoogleTask(listId, t);
        linked.push({ id: t.id, sourceId: gtaskSourceId(listId, created.id) });
      } catch (e) {
        errors.push(`${p.entry.name} : « ${t.title} » non envoyée dans Google Tasks (${(e as Error).message})`);
      }
    });
    pushBudget -= linked.length;
    if (!linked.length) return;
    try {
      withLock(p.entry.workbookId, () => {
        // Relu sous verrou : une ligne liée entre-temps (par une autre synchro) garde son lien.
        const repo = tasksRepo(p.entry.workbookId);
        const fresh = repo.findAll(true);
        const free = linked.filter(l => {
          const row = fresh.find(r => r.id === l.id);
          return row && !row.sourceId;
        });
        if (free.length) repo.updateMany(free.map(l => ({ id: l.id, sourceId: l.sourceId, tasksAccount: account })));
        rowsByCode[code] = repo.findAll(true);
      });
      result.pushed += linked.length;
    } catch (e) {
      errors.push(`${p.entry.name} : ${(e as Error).message}`);
    }
  }

  const inbox = buildInbox(opened, google, matches, rowsByCode, []);
  const sum = (k: keyof ProjectSyncResult) => results.reduce((n, r) => n + (r[k] as number), 0);
  return {
    account,
    projects: results,
    ignoredLists: matches.ignored,
    ambiguousLists: matches.ambiguous,
    created: sum('created'),
    closedInApp: sum('closedInApp'),
    reopenedInApp: sum('reopenedInApp'),
    closedInGoogle: sum('closedInGoogle'),
    reopenedInGoogle: sum('reopenedInGoogle'),
    pushed: sum('pushed'),
    updatedInGoogle: sum('updatedInGoogle'),
    inbox: inbox.tasks.length,
    inboxDetail: inbox,
    imported,
    errors
  };
}

// --- « À trier » ------------------------------------------------------------------

export interface InboxTask {
  listId: string;
  id: string;
  listTitle: string;
  title: string;
  notes: string;
  /** `yyyy-MM-dd` ou vide. */
  due: string;
  sourceUrl: string;
}

export interface InboxProject {
  code: string;
  name: string;
  color: string;
  /** Tâches de premier niveau (lots), où ranger la tâche. */
  lots: Array<{ id: string; title: string }>;
  /** Tâches ouvertes auxquelles rattacher la tâche Google, dans l'ordre de l'arbre ; `path` = « Lot › Tâche ». */
  targets: Array<{ id: string; title: string; path: string }>;
}

export interface Inbox {
  tasks: InboxTask[];
  projects: InboxProject[];
  errors: string[];
}

/** Tâches Google de la personne qu'aucun projet ne connaît encore, et les projets où elle peut les ranger. */
export function listInbox(): Inbox {
  const { opened, google, matches, rowsByCode, errors } = loadContext(true);
  return buildInbox(opened, google, matches, rowsByCode, errors);
}

function buildInbox(opened: OpenedProject[], google: GoogleTaskLite[], matches: ListMatches, rowsByCode: Record<string, TaskEntity[]>, errors: string[]): Inbox {
  const account = tasksAccount();
  const outListId = userProps().getProperty(OUT_LIST_KEY) || '';
  // Une tâche retirée d'un projet (« Ignorer » après une synchro) revient ici, pour la ranger ailleurs.
  const active = knownSourceIds(rowsByCode, '', 'active');
  const removed = knownSourceIds(rowsByCode, '', 'deleted');
  const tasks = inboxTasks(google, matches.byList, active, dismissedIds(), removed).map(t => ({
    listId: t.listId, id: t.id, listTitle: t.listTitle, title: t.title, notes: t.notes, due: gtaskDueDate(t.due), sourceUrl: t.sourceUrl
  }));
  const projects = opened.map(p => ({
    code: p.entry.code,
    name: p.entry.name,
    color: p.entry.color,
    lots: (rowsByCode[p.entry.code] || [])
      .filter(r => r.status !== 'deleted' && !r.parentId && !isDone(r.state))
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
      .map(r => ({ id: r.id, title: r.title })),
    targets: attachTargets(rowsByCode[p.entry.code] || [], account, outListId)
  }));
  return { tasks, projects, errors };
}

/** Tâches ouvertes qui peuvent recevoir une tâche Google, parcourues comme l'arbre (parent puis enfants, dans l'ordre). */
function attachTargets(rows: TaskEntity[], account: string, outListId: string): InboxProject['targets'] {
  const live = rows.filter(r => r.status !== 'deleted').sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const byId: Record<string, TaskEntity> = {};
  live.forEach(r => { byId[r.id] = r; });
  const tree = buildTree(live.map(r => ({ id: r.id, parentId: r.parentId || '', title: r.title, done: isDone(r.state) } as TaskNode)));
  const out: InboxProject['targets'] = [];
  const walk = (nodes: TaskNode[], path: string[]) => nodes.forEach(n => {
    const row = byId[n.id];
    // Une tâche terminée n'est pas proposée, ni ce qui est dessous.
    if (n.done) return;
    if (attachableLink(row, account, outListId) !== 'taken') out.push({ id: n.id, title: n.title, path: path.join(' › ') });
    walk(tree.children.get(n.id) || [], path.concat(n.title));
  });
  walk(tree.roots, []);
  return out;
}

/** La tâche Google de « À trier » à ranger, relue chez Google, et le projet où la ranger. */
function inboxSource(listId: string, taskId: string, code: unknown): { p: OpenedProject; task: GoogleTaskLite } {
  const p = openProject(code);
  if (!canEdit(p.role)) throw new Error('Lecture seule : tu es lecteur de ce projet.');
  const list = readTaskLists().find(l => l.id === listId);
  const task = list ? readListTasks(list).find(t => t.id === taskId) : undefined;
  if (!task) throw new Error('Tâche Google introuvable : elle a peut-être été supprimée.');
  if (task.completed) throw new Error('Cette tâche est déjà terminée dans Google Tasks.');
  return { p, task };
}

/** Range une tâche Google dans un projet (sous `parentId`, ou à la racine) ; elle reste liée à sa tâche Google. */
export function fileInboxTask(listId: string, taskId: string, code: unknown, parentId?: string): TaskPayload {
  const account = tasksAccount();
  const { p, task } = inboxSource(listId, taskId, code);
  const user = p.users.find(u => u.email === account);
  const owner = { name: (user && user.name) || account, email: account };
  return withLock(p.entry.workbookId, () => {
    const repo = tasksRepo(p.entry.workbookId);
    const sourceId = gtaskSourceId(listId, taskId);
    if (repo.findAll(true).some(r => r.sourceId === sourceId && r.status !== 'deleted')) throw new Error('Cette tâche est déjà rangée dans ce projet.');
    const { tree } = loadTree(repo);
    const parent = String(parentId || '').trim();
    if (parent && !tree.byId.get(parent)) throw new Error('Tâche parente introuvable.');
    if (parent && depthOf(tree, parent) >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : choisis une tâche moins profonde.`);
    const siblings = parent ? tree.children.get(parent) || [] : tree.roots;
    const [created] = repo.insertMany([importedTask(task, owner, siblings.length, parent)]);
    logChanges(p.entry.workbookId, [{ taskId: created.id, change: { field: 'created', before: '', after: created.title } }]);
    return toPayload(created);
  });
}

export interface AttachResult {
  task: TaskPayload;
  /** La copie poussée dans « MyAssistant » qu'elle remplace a été supprimée de Google Tasks. */
  replacedCopy: boolean;
  /** Ce qui n'a pas pu être fait, sans annuler le rattachement. */
  warnings: string[];
}

/**
 * Rattache une tâche Google de « À trier » à une tâche existante du projet, au
 * lieu d'en créer une nouvelle (doublon après une synchro, tâche assignée
 * depuis un document ou un espace Chat). La tâche de l'app reste maître du
 * titre et de l'échéance ; elle prend l'échéance Google si elle n'en a pas
 * (hors planning) et le lien d'origine. Les notes Google, absentes de la
 * description, vont dans l'Activité en commentaire. Une tâche déjà liée à une
 * autre tâche Google est refusée ; si elle n'était liée qu'à sa copie dans
 * « MyAssistant », la copie est supprimée de Google Tasks.
 */
export function attachInboxTask(listId: string, taskId: string, code: unknown, targetId: string): AttachResult {
  const account = tasksAccount();
  const { p, task } = inboxSource(listId, taskId, code);
  const outListId = userProps().getProperty(OUT_LIST_KEY) || '';
  const sourceId = gtaskSourceId(listId, taskId);
  let replaced: { listId: string; taskId: string } | null = null;
  const result = withLock(p.entry.workbookId, () => {
    const repo = tasksRepo(p.entry.workbookId);
    const rows = repo.findAll(true);
    if (rows.some(r => r.sourceId === sourceId && r.status !== 'deleted')) throw new Error('Cette tâche est déjà rangée dans ce projet.');
    const target = rows.find(r => r.id === targetId && r.status !== 'deleted');
    if (!target) throw new Error('Tâche introuvable : elle a peut-être été supprimée.');
    if (isDone(target.state)) throw new Error('Cette tâche est terminée : rouvre-la d\'abord, ou range la tâche Google comme nouvelle tâche.');
    const how = attachableLink(target, account, outListId);
    if (how === 'taken') throw new Error('Cette tâche est déjà liée à une autre tâche Google : range plutôt celle-ci comme sous-tâche.');
    if (how === 'replace') replaced = parseGtaskSourceId(target.sourceId);

    const patch: { id: string } & Partial<TaskEntity> = { id: target.id, sourceId, tasksAccount: account, updatedBy: account };
    const log: Array<{ taskId: string; change: { field: string; before: string; after: string } }> = [
      { taskId: target.id, change: { field: 'gtaskLinked', before: '', after: task.title.trim() } }
    ];
    if (task.sourceUrl) patch.sourceUrl = task.sourceUrl;
    const due = gtaskDueDate(task.due);
    if (due && !target.inPlanning && !target.due) {
      patch.due = due;
      log.push({ taskId: target.id, change: { field: 'due', before: '', after: due } });
    }
    const [updated] = repo.updateMany([patch]);
    logChanges(p.entry.workbookId, log);
    const notes = String(task.notes || '').trim();
    if (notes && String(target.description || '').indexOf(notes) < 0) addComment(p.entry.code, target.id, notes);
    return toPayload(updated || { ...target, ...patch });
  });
  const out: AttachResult = { task: result, replacedCopy: false, warnings: [] };
  const copy = replaced as { listId: string; taskId: string } | null;
  if (copy) {
    try {
      removeGoogleTask(copy.listId, copy.taskId);
      out.replacedCopy = true;
    } catch (e) {
      out.warnings.push(`Copie dans « ${OUT_LIST_TITLE} » non supprimée (${(e as Error).message}) : supprime-la à la main.`);
    }
  }
  return out;
}

/** Écarte une tâche Google de « À trier » pour la personne (elle reste dans Google Tasks). */
export function dismissInboxTask(listId: string, taskId: string): void {
  editorSession();
  const ids = Array.from(dismissedIds());
  const id = gtaskSourceId(listId, taskId);
  if (ids.indexOf(id) >= 0) return;
  ids.push(id);
  userProps().setProperty(DISMISSED_KEY, JSON.stringify(ids.slice(-MAX_DISMISSED)));
}

/**
 * Point d'entrée du déclencheur (il s'exécute en tant que la personne qui l'a
 * installé). Une erreur est relancée : Google envoie alors son avis d'échec
 * au propriétaire du déclencheur. Pas de LOGS dans le classeur central, où un
 * simple membre n'écrit pas.
 */
export function syncGoogleTasksTrigger(): void {
  try {
    upgradeTrigger();
    const now = new Date();
    const tz = Session.getScriptTimeZone();
    if (!inSyncHours(Number(Utilities.formatDate(now, tz, 'u')), Number(Utilities.formatDate(now, tz, 'H')))) return;
    const s = session();
    // Devenu lecteur partout : le déclencheur se retire au lieu d'échouer à chaque passage.
    if (!s.setupError && !hasEditableProject(s)) {
      ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
      console.warn(`Synchro Google Tasks de ${s.email} coupée : ${NO_EDITABLE_PROJECT}`);
      return;
    }
    const r = syncGoogleTasks();
    if (r.errors.length) console.warn(`Synchro Google Tasks de ${r.account} : ${r.errors.join(' ; ')}`);
  } catch (e) {
    console.error(`Synchro Google Tasks : ${(e as Error).message}`);
    throw e;
  }
}

/** Repose au nouvel intervalle un déclencheur posé avant lui ; un lecteur partout garde l'ancien, retiré juste après. */
function upgradeTrigger(): void {
  if (!ownTriggers().length || userProps().getProperty(TRIGGER_MINUTES_KEY) === String(AUTO_SYNC_MINUTES)) return;
  try {
    setTasksAutoSync(true);
  } catch {
    // Plus éditeur nulle part : syncGoogleTasksTrigger retire le déclencheur.
  }
}

function ownTriggers(): GoogleAppsScript.Script.Trigger[] {
  // getProjectTriggers ne renvoie que les déclencheurs de l'utilisateur courant.
  return ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === TASKS_TRIGGER_HANDLER);
}

export function getTasksAutoSync(): boolean {
  return ownTriggers().length > 0;
}

/** Active ou coupe la synchro toutes les 30 minutes de la personne connectée — idempotent, jamais deux déclencheurs. */
export function setTasksAutoSync(enabled: boolean): boolean {
  if (enabled) editorSession();
  ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  if (enabled) {
    ScriptApp.newTrigger(TASKS_TRIGGER_HANDLER).timeBased().everyMinutes(AUTO_SYNC_MINUTES).create();
    userProps().setProperty(TRIGGER_MINUTES_KEY, String(AUTO_SYNC_MINUTES));
  }
  return getTasksAutoSync();
}
