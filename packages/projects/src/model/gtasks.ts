/**
 * Synchronisation Google Tasks ↔ tâches de projet (DECISIONS.md D-023, D-030)
 * — cœur pur, sans appel Apps Script, testé hors ligne. Reprend les règles de
 * l'ancien module backlog (gtasks/plan.ts, retiré par D-037), adaptées à une app qui
 * s'exécute en tant qu'utilisateur et range ses tâches par projet :
 *
 *   - chacun synchronise ses propres Google Tasks ; une liste va dans le projet
 *     dont le nom ou le code est son titre (casse et accents ignorés), parmi
 *     les projets où il peut écrire. Une liste qui ne correspond à rien, ou à
 *     plusieurs projets, est ignorée ;
 *   - une tâche Google ouverte et pas encore connue devient une tâche du projet ;
 *     une tâche déjà terminée n'est jamais importée ;
 *   - le lien est porté par `sourceId` = `GTASK:<listId>:<taskId>` et le compte
 *     dont vient la tâche par `tasksAccount` : seule la session de ce compte
 *     modifie la tâche Google ;
 *   - seul l'état « terminé / pas terminé » est synchronisé ; en cas de
 *     divergence, le côté modifié le plus récemment l'emporte (`updated` de la
 *     tâche Google contre `updatedAt` de la ligne) ;
 *   - une tâche supprimée dans l'app (ligne `deleted`) n'est jamais réimportée ;
 *   - `sourceUrl` garde le lien d'origine (mail, sinon document ou espace Chat
 *     qui l'a assignée, sinon la tâche elle-même), mis à jour au passage ;
 *   - un seul tri, dans l'app : une tâche Google ouverte d'une autre liste
 *     attend dans « À trier » que la personne lui choisisse un projet ;
 *   - en sens inverse, les tâches ouvertes de la personne (sans sous-tâche)
 *     partent dans une seule liste Google, « MyAssistant », titre préfixé par
 *     le code du projet ; l'app y reste maître du titre et de l'échéance.
 */

import { DEFAULT_PRIORITY } from '../shared/choices';
import { OwnerPerson } from '../shared/owners';
import { TaskEntity } from './task';

export const GTASK_PREFIX = 'GTASK:';
export const GOOGLE_TASKS_SOURCE = 'Google Tasks';

export interface GoogleTaskLite {
  listId: string;
  listTitle: string;
  id: string;
  title: string;
  notes: string;
  /** RFC 3339 tel que renvoyé par l'API, ou vide. */
  due: string;
  completed: boolean;
  /** RFC 3339 : dernière modification côté Google. */
  updated: string;
  /** Lien d'origine (voir `gtaskSourceUrl`), ou vide. */
  sourceUrl: string;
}

/** Les champs d'une tâche de l'API dont on tire le lien d'origine. */
export interface GoogleTaskLinks {
  links?: Array<{ type?: string; link?: string }>;
  assignmentInfo?: { linkToTask?: string };
  webViewLink?: string;
}

/** Le mail d'origine d'abord, puis le document ou l'espace Chat qui a assigné la tâche, puis la tâche dans Google Tasks. */
export function gtaskSourceUrl(task: GoogleTaskLinks): string {
  const email = (task.links || []).find(l => l.type === 'email' && l.link);
  if (email) return email.link!;
  const assigned = task.assignmentInfo && task.assignmentInfo.linkToTask;
  return assigned || task.webViewLink || '';
}

export function gtaskSourceId(listId: string, taskId: string): string {
  return `${GTASK_PREFIX}${listId}:${taskId}`;
}

export function parseGtaskSourceId(sourceId: string | undefined): { listId: string; taskId: string } | null {
  const m = /^GTASK:([^:]+):(.+)$/.exec(String(sourceId || ''));
  return m ? { listId: m[1], taskId: m[2] } : null;
}

/** `2026-08-15T00:00:00.000Z` → `2026-08-15` ; l'API Tasks ne garde que la date. */
export function gtaskDueDate(due: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(due || '') ? due.slice(0, 10) : '';
}

/** `2026-08-15` → la forme attendue par l'API (minuit UTC ; l'heure est ignorée). */
export function gtaskDue(date: string): string | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? `${date}T00:00:00.000Z` : undefined;
}

/**
 * La tâche liée appartient-elle au compte connecté ? Seul ce compte peut la
 * modifier dans Google Tasks. Sans compte noté (ligne liée avant la colonne),
 * on tente : l'API refusera si la tâche n'est pas la sienne.
 */
export function ownsLinkedTask(tasksAccount: string | undefined, currentAccount: string): boolean {
  const owner = String(tasksAccount || '').trim().toLowerCase();
  return !owner || owner === String(currentAccount || '').trim().toLowerCase();
}

/** Clé de comparaison d'un titre de liste et d'un nom ou code de projet : sans casse, sans accents, espaces réduits. */
export function matchKey(value: unknown): string {
  return String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export interface ProjectRef {
  code: string;
  name: string;
}

export interface ListMatches {
  /** Liste Google → code du projet. */
  byList: Record<string, string>;
  matched: Array<{ listId: string; listTitle: string; code: string }>;
  /** Titres des listes qui ne correspondent à aucun projet modifiable. */
  ignored: string[];
  /** Titres des listes qui correspondent à plusieurs projets : ignorées aussi. */
  ambiguous: string[];
}

export function matchLists(lists: Array<{ id: string; title: string }>, projects: ProjectRef[]): ListMatches {
  const out: ListMatches = { byList: {}, matched: [], ignored: [], ambiguous: [] };
  lists.forEach(list => {
    const key = matchKey(list.title);
    const hits = key ? projects.filter(p => matchKey(p.name) === key || matchKey(p.code) === key) : [];
    const codes = hits.map(h => h.code).filter((c, i, all) => all.indexOf(c) === i);
    if (codes.length === 1) {
      out.byList[list.id] = codes[0];
      out.matched.push({ listId: list.id, listTitle: list.title, code: codes[0] });
    } else if (codes.length > 1) out.ambiguous.push(list.title);
    else out.ignored.push(list.title);
  });
  return out;
}

/** Une ligne de l'onglet Tasks, vue par la synchro. */
export interface LinkedTaskLite {
  id: string;
  sourceId: string;
  done: boolean;
  updatedAt: string | Date;
  sourceUrl: string;
  deleted: boolean;
  tasksAccount: string;
}

export interface ProjectSyncInput {
  projectCode: string;
  /** Compte connecté (adresse en minuscules). */
  account: string;
  /** Tâches Google lues, toutes listes confondues. */
  tasks: GoogleTaskLite[];
  /** Liste Google → code du projet où importer ses nouvelles tâches. */
  byList: Record<string, string>;
  /** Lignes du projet, y compris supprimées. */
  rows: LinkedTaskLite[];
  /** `sourceId` déjà liés (ou supprimés) dans un autre projet : jamais importés ici. */
  elsewhere: Set<string>;
  /** Liste où l'app pousse les tâches : son lien vers la tâche Google ne remplace pas le lien d'origine. */
  outListId?: string;
}

export interface ProjectSyncPlan {
  toCreate: GoogleTaskLite[];
  /** Lignes dont l'état doit suivre Google. */
  appUpdates: Array<{ id: string; done: boolean }>;
  /** Tâches Google dont l'état doit suivre l'app. */
  googleUpdates: Array<{ listId: string; taskId: string; done: boolean }>;
  /** Lignes dont le lien d'origine manque ou a changé. */
  urlUpdates: Array<{ id: string; sourceUrl: string }>;
  /** Lignes liées sans compte noté, dont la tâche est dans les listes du compte connecté. */
  accountUpdates: string[];
}

function timeOf(value: string | Date): number {
  const time = value instanceof Date ? value.getTime() : new Date(value || 0).getTime();
  return isNaN(time) ? 0 : time;
}

export function planProjectSync(input: ProjectSyncInput): ProjectSyncPlan {
  const mine: Record<string, LinkedTaskLite> = {};
  const known: Record<string, boolean> = {};
  input.rows.forEach(row => {
    if (!row.sourceId) return;
    known[row.sourceId] = true;
    if (row.deleted || row.sourceId.indexOf(GTASK_PREFIX) !== 0) return;
    // La tâche d'un autre compte n'est pas dans nos listes ; par sécurité, on n'y touche pas.
    if (!ownsLinkedTask(row.tasksAccount, input.account)) return;
    mine[row.sourceId] = row;
  });

  const plan: ProjectSyncPlan = { toCreate: [], appUpdates: [], googleUpdates: [], urlUpdates: [], accountUpdates: [] };
  input.tasks.forEach(task => {
    if (!task.title || !task.title.trim()) return;
    const sourceId = gtaskSourceId(task.listId, task.id);
    const row = mine[sourceId];
    if (!row) {
      if (task.completed || known[sourceId] || input.elsewhere.has(sourceId)) return;
      if (input.byList[task.listId] === input.projectCode) plan.toCreate.push(task);
      return;
    }
    if (!String(row.tasksAccount || '').trim()) plan.accountUpdates.push(row.id);
    if (task.listId !== input.outListId && task.sourceUrl && task.sourceUrl !== row.sourceUrl) plan.urlUpdates.push({ id: row.id, sourceUrl: task.sourceUrl });
    if (row.done === task.completed) return;
    if (timeOf(task.updated) >= timeOf(row.updatedAt)) plan.appUpdates.push({ id: row.id, done: task.completed });
    else plan.googleUpdates.push({ listId: task.listId, taskId: task.id, done: row.done });
  });
  return plan;
}

/**
 * Tâche de projet tirée d'une tâche Google : hors planning (origine
 * `gtasks`), à la racine ou sous la tâche choisie, portée par la personne qui
 * synchronise.
 */
export function importedTask(task: GoogleTaskLite, owner: OwnerPerson, order: number, parentId = ''): Omit<TaskEntity, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    parentId,
    title: task.title.trim(),
    description: task.notes || '',
    state: 'Not started',
    priority: DEFAULT_PRIORITY,
    owner: owner.name,
    ownerPeople: [owner],
    tags: [],
    inPlanning: false,
    start: '',
    end: '',
    due: gtaskDueDate(task.due),
    progress: null,
    order,
    dependencies: [],
    milestone: false,
    locked: '',
    type: '',
    frequency: '',
    recurrence: null,
    source: GOOGLE_TASKS_SOURCE,
    sourceId: gtaskSourceId(task.listId, task.id),
    sourceUrl: task.sourceUrl,
    tasksAccount: String(owner.email || '').trim().toLowerCase(),
    links: '',
    customFields: null,
    template: false,
    activeFields: [],
    watchers: null,
    effort: null,
    assignments: null,
    createdBy: owner.email,
    updatedBy: owner.email,
    status: 'active'
  };
}

/**
 * « À trier » : tâches Google ouvertes qu'aucun projet n'a (lignes non
 * supprimées dans `known`), hors de celles que la personne a écartées. Les
 * listes au nom d'un projet y sont rangées d'office ; une de leurs tâches n'y
 * revient que si elle a été retirée d'un projet (`removed`), pour pouvoir la
 * ranger ailleurs.
 */
export function inboxTasks(
  tasks: GoogleTaskLite[], byList: Record<string, string>, known: Set<string>, dismissed: Set<string>, removed: Set<string> = new Set()
): GoogleTaskLite[] {
  return tasks.filter(t => {
    if (t.completed || !t.title || !t.title.trim()) return false;
    const sourceId = gtaskSourceId(t.listId, t.id);
    if (byList[t.listId] && !removed.has(sourceId)) return false;
    return !known.has(sourceId) && !dismissed.has(sourceId);
  });
}

/** Titre d'une tâche poussée dans la liste « MyAssistant » : `[MIGR] Relancer François`. */
export function pushTitle(code: string, title: string): string {
  return `[${code}] ${String(title || '').trim()}`;
}

/** Une ligne vue par la poussée vers Google. */
export interface PushRow {
  id: string;
  title: string;
  description: string;
  due: string;
  done: boolean;
  deleted: boolean;
  sourceId: string;
  tasksAccount: string;
  /** La personne qui synchronise fait partie des responsables. */
  mine: boolean;
  /** A au moins une sous-tâche non supprimée. */
  hasChildren: boolean;
  /** Occurrence d'une série qui tombe trop loin (model/recurrence.ts) : poussée plus tard. */
  later?: boolean;
}

export interface PushPlan {
  /** Lignes à créer dans la liste « MyAssistant ». */
  toInsert: Array<{ id: string; title: string; notes: string; due: string }>;
  /** Tâches de la liste « MyAssistant » dont le titre ou l'échéance doit suivre l'app. */
  toPatch: Array<{ listId: string; taskId: string; title: string; due: string }>;
}

/**
 * Ce que l'app pousse vers la liste « MyAssistant » de la personne : ses
 * tâches ouvertes sans sous-tâche et pas encore liées (les occurrences d'une
 * série seulement à l'approche de leur date), puis le titre et
 * l'échéance de celles déjà poussées. Les tâches venues d'une autre liste ne
 * sont pas touchées : celles qu'on lui a assignées ne se renomment pas.
 */
export function planPush(input: { code: string; account: string; outListId: string; rows: PushRow[]; tasks: GoogleTaskLite[] }): PushPlan {
  const plan: PushPlan = { toInsert: [], toPatch: [] };
  const google: Record<string, GoogleTaskLite> = {};
  input.tasks.forEach(t => { google[gtaskSourceId(t.listId, t.id)] = t; });
  input.rows.forEach(row => {
    if (row.deleted || row.done || !row.title.trim()) return;
    const title = pushTitle(input.code, row.title);
    if (!row.sourceId) {
      if (row.mine && !row.hasChildren && !row.later) plan.toInsert.push({ id: row.id, title, notes: row.description || '', due: row.due || '' });
      return;
    }
    const link = parseGtaskSourceId(row.sourceId);
    if (!link || link.listId !== input.outListId || !ownsLinkedTask(row.tasksAccount, input.account)) return;
    const task = google[row.sourceId];
    if (task && (task.title !== title || gtaskDueDate(task.due) !== (row.due || ''))) {
      plan.toPatch.push({ listId: link.listId, taskId: link.taskId, title, due: row.due || '' });
    }
  });
  return plan;
}

/**
 * Une tâche de projet peut-elle recevoir une tâche Google de « À trier » ?
 * `free` : sans lien ; `replace` : liée seulement à la copie que l'app a
 * poussée dans la liste « MyAssistant » de la personne, que la tâche Google
 * rattachée remplace ; `taken` : déjà liée à une autre tâche Google (d'une
 * autre liste, ou d'un autre compte) ou à une autre source : un seul lien
 * par tâche.
 */
export function attachableLink(row: { sourceId?: string; tasksAccount?: string }, account: string, outListId: string): 'free' | 'replace' | 'taken' {
  if (!row.sourceId) return 'free';
  const link = parseGtaskSourceId(row.sourceId);
  return link && outListId && link.listId === outListId && ownsLinkedTask(row.tasksAccount, account) ? 'replace' : 'taken';
}
