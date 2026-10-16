/**
 * Synchronisation Google Tasks de la personne connectée (DECISIONS.md D-023,
 * D-030) : lecture de ses listes, application du plan calculé par
 * model/gtasks.ts dans chaque projet où elle peut écrire, déclencheur
 * automatique à elle. Les appels à Google se font hors du verrou du script,
 * partagé par tous les utilisateurs ; chaque projet est écrit sous verrou.
 */

import { canEdit } from '../model/access';
import { DONE, TaskEntity, isDone } from '../model/task';
import {
  GoogleTaskLite, LinkedTaskLite, importedTask, matchLists, ownsLinkedTask, parseGtaskSourceId, planProjectSync
} from '../model/gtasks';
import { OpenedProject, openProject, session } from './workspace';
import { withLock } from './sheets';
import { logChanges, tasksRepo, today } from './tasks';
import { createNextOccurrences } from './linked-tasks';
import { readListTasks, readTaskLists, setGoogleDone, tasksAccount } from './google-tasks';

export const TASKS_TRIGGER_HANDLER = 'onGoogleTasksTimer';
const AUTO_SYNC_MINUTES = 15;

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
  nextOccurrences: number;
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
  nextOccurrences: number;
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

export function syncGoogleTasks(): TasksSyncResult {
  const account = tasksAccount();
  const s = session();
  if (s.setupError) throw new Error(s.setupError);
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

  // Lecture sans verrou : quelles listes lire, quels sourceId sont déjà pris ailleurs.
  const rowsByCode: Record<string, TaskEntity[]> = {};
  const readLists: Record<string, boolean> = {};
  Object.keys(matches.byList).forEach(id => { readLists[id] = true; });
  opened.forEach(p => {
    const rows = tasksRepo(p.entry.workbookId).findAll(true);
    rowsByCode[p.entry.code] = rows;
    // Une tâche déjà liée garde sa synchro même si sa liste a changé de nom.
    rows.forEach(r => {
      const link = parseGtaskSourceId(r.sourceId);
      if (link && r.status !== 'deleted' && ownsLinkedTask(r.tasksAccount, account)) readLists[link.listId] = true;
    });
  });
  const google: GoogleTaskLite[] = [];
  lists.filter(l => readLists[l.id]).forEach(l => {
    try {
      google.push(...readListTasks(l));
    } catch (e) {
      errors.push(`Liste « ${l.title} » : ${(e as Error).message}`);
    }
  });

  const taken = (except: string): Set<string> => {
    const out = new Set<string>();
    Object.keys(rowsByCode).filter(c => c !== except).forEach(c => rowsByCode[c].forEach(r => { if (r.sourceId) out.add(r.sourceId); }));
    return out;
  };

  const results: ProjectSyncResult[] = [];
  opened.forEach(p => {
    const code = p.entry.code;
    const result: ProjectSyncResult = {
      code, name: p.entry.name, lists: matches.matched.filter(m => m.code === code).map(m => m.listTitle),
      created: 0, closedInApp: 0, reopenedInApp: 0, closedInGoogle: 0, reopenedInGoogle: 0, nextOccurrences: 0
    };
    const user = p.users.find(u => u.email === account);
    const owner = { name: (user && user.name) || account, email: account };
    let googleUpdates: Array<{ listId: string; taskId: string; done: boolean }> = [];
    try {
      withLock(() => {
        const repo = tasksRepo(p.entry.workbookId);
        const rows = repo.findAll(true);
        const plan = planProjectSync({ projectCode: code, account, tasks: google, byList: matches.byList, rows: rows.map(lite), elsewhere: taken(code) });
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

        // Terminée dans Google : une tâche récurrente reçoit son occurrence suivante, comme depuis l'app.
        const closed = plan.appUpdates.filter(u => u.done).map(u => u.id);
        const next = closed.length ? createNextOccurrences(repo, repo.findAll(), closed, account, today()) : [];
        next.forEach(t => log.push({ taskId: t.id, change: { field: 'created', before: '', after: t.title } }));
        logChanges(p.entry.workbookId, log);

        // Les sourceId pris ici ne peuvent plus être importés dans un autre projet.
        rowsByCode[code] = rows.concat(created, next);
        googleUpdates = plan.googleUpdates;
        result.created = created.length;
        result.closedInApp = closed.length;
        result.reopenedInApp = plan.appUpdates.length - closed.length;
        result.nextOccurrences = next.length;
      });
    } catch (e) {
      errors.push(`${p.entry.name} : ${(e as Error).message}`);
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
    results.push(result);
  });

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
    nextOccurrences: sum('nextOccurrences'),
    errors
  };
}

/**
 * Point d'entrée du déclencheur (il s'exécute en tant que la personne qui l'a
 * installé). Une erreur est relancée : Google envoie alors son avis d'échec
 * au propriétaire du déclencheur. Pas de LOGS dans le classeur central, où un
 * simple membre n'écrit pas.
 */
export function syncGoogleTasksTrigger(): void {
  try {
    const r = syncGoogleTasks();
    if (r.errors.length) console.warn(`Synchro Google Tasks de ${r.account} : ${r.errors.join(' ; ')}`);
  } catch (e) {
    console.error(`Synchro Google Tasks : ${(e as Error).message}`);
    throw e;
  }
}

function ownTriggers(): GoogleAppsScript.Script.Trigger[] {
  // getProjectTriggers ne renvoie que les déclencheurs de l'utilisateur courant.
  return ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === TASKS_TRIGGER_HANDLER);
}

export function getTasksAutoSync(): boolean {
  return ownTriggers().length > 0;
}

/** Active ou coupe la synchro toutes les 15 minutes de la personne connectée — idempotent, jamais deux déclencheurs. */
export function setTasksAutoSync(enabled: boolean): boolean {
  if (enabled) {
    const s = session();
    if (s.setupError) throw new Error(s.setupError);
  }
  ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  if (enabled) ScriptApp.newTrigger(TASKS_TRIGGER_HANDLER).timeBased().everyMinutes(AUTO_SYNC_MINUTES).create();
  return getTasksAutoSync();
}
