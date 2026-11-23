import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfig } from '@myassistant/core';
import { FakeGas, FakeTaskList } from './fake-gas';
import { createProject, install, saveMember, saveUser } from './workspace';
import { createTask, deleteTask, getBoard, listActivity, listTrash, moveTask, restoreTask, updateTask } from './tasks';
import {
  OUT_LIST_TITLE, TASKS_TRIGGER_HANDLER, attachInboxTask, dismissInboxTask, fileInboxTask, getTasksAutoSync, listInbox, setTasksAutoSync,
  inSyncHours, syncGoogleTasks, syncGoogleTasksTrigger
} from './gtasks-sync';

const ANN = 'ann@corp.com'; // admin global, donc admin de tous les projets
const PAUL = 'paul@corp.com'; // éditeur de MIGR, lecteur de DATA
const VERA = 'vera@corp.com'; // lectrice de MIGR

let gas: FakeGas;
let clock = Date.parse('2026-10-12T08:00:00'); // heure locale : le faux Apps Script a le fuseau de la machine
const tick = () => vi.setSystemTime((clock += 60000));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock = Date.parse('2026-10-12T08:00:00');
  vi.setSystemTime(clock);
  gas = new FakeGas();
  gas.install();
  gas.as(ANN);
  gas.deployedBy(ANN);
  const central = gas.createBook('MyAssistant_Data', ANN);
  gas.properties.DATA_SPREADSHEET_ID = central.id;
  getConfig(true);
  install();
  saveUser({ email: PAUL, name: 'Paul', role: 'member' });
  saveUser({ email: VERA, role: 'member' });
  createProject({ code: 'MIGR', name: 'Migration' });
  createProject({ code: 'DATA', name: 'Équipe Données' });
  saveMember('MIGR', { email: PAUL, role: 'editor' });
  saveMember('MIGR', { email: VERA, role: 'viewer' });
  saveMember('DATA', { email: PAUL, role: 'viewer' });
  tick();
});

afterEach(() => {
  vi.useRealTimers();
});

const tasksOf = (code: string) => getBoard(code).tasks;

function paulLists(): { migr: FakeTaskList; data: FakeTaskList; perso: FakeTaskList } {
  return { migr: gas.addTaskList(PAUL, 'migration'), data: gas.addTaskList(PAUL, 'EQUIPE DONNEES'), perso: gas.addTaskList(PAUL, 'Perso') };
}

describe('Google Tasks sync', () => {
  it('imports open tasks of a matching list into the project, owned by the user', () => {
    const { migr, perso } = paulLists();
    gas.addGTask(migr, { title: 'Relancer François', notes: 'voir mail', due: '2026-10-20T00:00:00.000Z', links: [{ type: 'email', link: 'https://mail.google.com/m/1' }] });
    gas.addGTask(migr, { title: 'Déjà fait', status: 'completed' });
    gas.addGTask(perso, { title: 'Courses' });
    gas.as(PAUL);
    const result = syncGoogleTasks();
    expect(result).toMatchObject({ account: PAUL, created: 1, ignoredLists: ['EQUIPE DONNEES', 'Perso'] });
    // Ce passage dit ce qu'il a importé d'office, et ce qui attend dans « À trier ».
    expect(result.imported).toEqual([{ code: 'MIGR', projectName: 'Migration', id: expect.any(String), title: 'Relancer François' }]);
    expect(result.inboxDetail.tasks.map(t => t.title)).toEqual(['Courses']);
    expect(result.inbox).toBe(1);

    const [task] = tasksOf('MIGR');
    expect(task).toMatchObject({
      title: 'Relancer François', description: 'voir mail', due: '2026-10-20', inPlanning: false, source: 'Google Tasks',
      sourceUrl: 'https://mail.google.com/m/1', googleTaskLinked: true, tasksAccount: PAUL, owners: [{ name: 'Paul', email: PAUL }]
    });
    expect(listActivity('MIGR', task.id).map(a => a.field)).toEqual(['created']);
    // Un second passage ne crée rien de plus.
    expect(syncGoogleTasks().created).toBe(0);
  });

  it('ignores projects where the user is only a viewer', () => {
    gas.addGTask(gas.addTaskList(VERA, 'Migration'), { title: 'x' });
    gas.as(VERA);
    expect(() => syncGoogleTasks()).toThrow(/éditeur d'aucun projet/);
    gas.as(PAUL);
    gas.addGTask(gas.addTaskList(PAUL, 'Équipe données'), { title: 'y' });
    expect(syncGoogleTasks().ignoredLists).toEqual(['Équipe données']);
    gas.as(ANN);
    expect(tasksOf('MIGR')).toEqual([]);
    expect(tasksOf('DATA')).toEqual([]);
  });

  it('e-mails the watchers, from the syncing account, when a card is ticked in Google Tasks', () => {
    const { migr } = paulLists();
    const g = gas.addGTask(migr, { title: 'Livrer' });
    gas.as(PAUL);
    syncGoogleTasks();
    const id = tasksOf('MIGR')[0].id;
    updateTask('MIGR', id, { watchers: [{ name: 'Vera', email: VERA }] });
    gas.mails = [];
    tick();
    Object.assign(g, { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ closedInApp: 1 });
    expect(gas.mails.map(m => [m.from, m.to, m.subject])).toEqual([[PAUL, VERA, '[MyAssistant] « Livrer » est terminée']]);
    expect(listActivity('MIGR', id).map(a => `${a.field}:${a.after}`)).toContain('watchersNotified:Vera');
    gas.mails = [];
    tick();
    syncGoogleTasks();
    expect(gas.mails).toEqual([]);
  });

  it('syncs done and open both ways, the latest change winning', () => {
    const { migr } = paulLists();
    const g = gas.addGTask(migr, { title: 'A' });
    gas.as(PAUL);
    syncGoogleTasks();
    const id = tasksOf('MIGR')[0].id;

    // Terminée dans Google → Done dans l'app.
    tick();
    Object.assign(g, { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ closedInApp: 1 });
    expect(tasksOf('MIGR')[0].state).toBe('Done');
    expect(listActivity('MIGR', id).map(a => `${a.field}:${a.after}`)).toContain('state:Done');

    // Rouverte dans l'app → poussée tout de suite.
    tick();
    updateTask('MIGR', id, { state: 'In progress' });
    expect(gas.gtask(PAUL, g.id)).toMatchObject({ status: 'needsAction', completed: null });

    // Terminée dans l'app → poussée tout de suite.
    tick();
    updateTask('MIGR', id, { state: 'Done' });
    expect(gas.gtask(PAUL, g.id)!.status).toBe('completed');

    // Rouverte dans Google après coup → l'app suit.
    tick();
    Object.assign(g, { status: 'needsAction', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ reopenedInApp: 1 });
    expect(tasksOf('MIGR')[0].state).toBe('Not started');
  });

  it('does not push to another user\'s Google task; their next sync does', () => {
    const list = gas.addTaskList(ANN, 'MIGR');
    const g = gas.addGTask(list, { title: 'Tâche d\'Ann' });
    gas.as(ANN);
    syncGoogleTasks();
    const id = tasksOf('MIGR')[0].id;

    tick();
    gas.as(PAUL);
    updateTask('MIGR', id, { state: 'Done' });
    expect(gas.gtask(ANN, g.id)!.status).toBe('needsAction');

    tick();
    gas.as(ANN);
    expect(syncGoogleTasks()).toMatchObject({ closedInGoogle: 1, closedInApp: 0 });
    expect(gas.gtask(ANN, g.id)!.status).toBe('completed');
  });

  it('generates the occurrences of a recurring task, like MS Project, and regenerates the untouched ones', () => {
    gas.as(PAUL);
    const me = [{ name: 'Paul', email: PAUL }];
    const lot = createTask('MIGR', { title: 'Lot 1', origin: 'gantt' });
    const series = createTask('MIGR', {
      title: 'Point hebdo', parentId: lot.id, origin: 'gantt', owners: me,
      recurrence: { pattern: 'Weekly', every: 1, days: [1, 4], start: '2026-10-12', count: 4, duration: 1 }
    });
    expect(series).toMatchObject({ frequency: 'Weekly', start: '2026-10-12', end: '2026-10-22', series: { pattern: 'Weekly', count: 4 } });
    const occ = () => tasksOf('MIGR').filter(t => t.parentId === series.id).sort((a, b) => a.start.localeCompare(b.start));
    expect(occ().map(t => [t.title, t.start, t.end, t.inPlanning])).toEqual([
      ['Point hebdo 1', '2026-10-12', '2026-10-12', true], ['Point hebdo 2', '2026-10-15', '2026-10-15', true],
      ['Point hebdo 3', '2026-10-19', '2026-10-19', true], ['Point hebdo 4', '2026-10-22', '2026-10-22', true]
    ]);
    expect(occ()[0]).toMatchObject({ owners: me, occurrence: { series: series.id, n: 1 } });
    // La série est un parent comme un autre : sa barre couvre ses occurrences.
    expect(getBoard('MIGR').rollups[series.id]).toMatchObject({ start: '2026-10-12', end: '2026-10-22' });

    // Une occurrence commencée reste ; les autres suivent le nouveau rythme.
    updateTask('MIGR', occ()[0].id, { state: 'Done' });
    const res = updateTask('MIGR', series.id, {
      title: 'Revue', recurrence: { pattern: 'Weekly', every: 1, days: [1], start: '2026-10-12', count: 3, duration: 1 }
    });
    expect(res.occurrences).toBe(3);
    expect(occ().map(t => [t.title, t.start, t.state])).toEqual([
      ['Point hebdo 1', '2026-10-12', 'Done'], ['Revue 2', '2026-10-19', 'Not started'], ['Revue 3', '2026-10-26', 'Not started']
    ]);

    // Plus de récurrence : la tâche redevient ordinaire, ses sous-tâches restent.
    const plain = updateTask('MIGR', series.id, { recurrence: null }).task;
    expect(plain).toMatchObject({ series: null, frequency: '' });
    expect(occ()).toHaveLength(3);
  });

  it('refuses a recurrence that would not fit the tree or has no end', () => {
    gas.as(PAUL);
    const weekly = { pattern: 'Weekly' as const, start: '2026-10-12', count: 2 };
    const a = createTask('MIGR', { title: 'A' });
    createTask('MIGR', { title: 'A1', parentId: a.id });
    expect(() => updateTask('MIGR', a.id, { recurrence: weekly })).toThrow(/déjà des sous-tâches/);
    expect(() => createTask('MIGR', { title: 'B', recurrence: { pattern: 'Weekly', start: '2026-10-12' } })).toThrow(/s'arrête/);
    expect(() => createTask('MIGR', { title: 'C', recurrence: { ...weekly, count: 101 } })).toThrow(/100 occurrences/);
    const l2 = createTask('MIGR', { title: 'L2', parentId: a.id });
    const l3 = createTask('MIGR', { title: 'L3', parentId: l2.id });
    const l4 = createTask('MIGR', { title: 'L4', parentId: l3.id });
    const l5 = createTask('MIGR', { title: 'L5', parentId: l4.id });
    expect(() => createTask('MIGR', { title: 'L6', parentId: l5.id, recurrence: weekly })).toThrow(/dernier niveau/);
  });

  it('pushes only the occurrences due within a week to Google Tasks', () => {
    gas.as(PAUL);
    createTask('MIGR', {
      title: 'Point', owners: [{ name: 'Paul', email: PAUL }],
      recurrence: { pattern: 'Weekly', days: [1], start: '2026-10-12', count: 4 }
    });
    syncGoogleTasks();
    const out = (gas.taskLists.get(PAUL) || []).find(l => l.title === OUT_LIST_TITLE)!;
    expect(out.items.map(i => i.title).sort()).toEqual(['[MIGR] Point 1', '[MIGR] Point 2']);
    // Une semaine plus tard, la suivante entre dans l'horizon.
    clock = Date.parse('2026-10-19T08:00:00');
    vi.setSystemTime(clock);
    syncGoogleTasks();
    expect(out.items.map(i => i.title).sort()).toEqual(['[MIGR] Point 1', '[MIGR] Point 2', '[MIGR] Point 3']);
  });

  it('makes the end of a planned task its due date, not an unplanned one', () => {
    gas.as(PAUL);
    const planned = createTask('MIGR', { title: 'Bascule', origin: 'gantt', start: '2026-10-19', end: '2026-10-21', due: '2026-10-01' });
    expect(planned.due).toBe('2026-10-21');
    // Glisser dans le Gantt n'envoie que début / fin : l'échéance suit.
    expect(updateTask('MIGR', planned.id, { start: '2026-10-26', end: '2026-10-28' }).task.due).toBe('2026-10-28');
    const free = createTask('MIGR', { title: 'Relire', due: '2026-10-05' });
    expect(updateTask('MIGR', free.id, { end: '2026-10-30' }).task.due).toBe('2026-10-05');
  });

  it('pushes dependent planned tasks when a task finishes later, but not a locked one', () => {
    gas.as(PAUL);
    const a = createTask('MIGR', { title: 'A', origin: 'gantt', start: '2026-10-05', end: '2026-10-09' });
    const b = createTask('MIGR', { title: 'B', origin: 'gantt', start: '2026-10-12', end: '2026-10-13', dependencies: [a.id] });
    const m = createTask('MIGR', { title: 'Go', origin: 'gantt', start: '2026-10-14', end: '2026-10-14', milestone: true, locked: true, dependencies: [b.id] });
    updateTask('MIGR', a.id, { start: '2026-10-05', end: '2026-10-12' });
    const board = getBoard('MIGR');
    const byId = (id: string) => board.tasks.find(x => x.id === id)!;
    expect(byId(b.id)).toMatchObject({ start: '2026-10-13', end: '2026-10-14', due: '2026-10-14' });
    expect(byId(m.id)).toMatchObject({ start: '2026-10-14', end: '2026-10-14', locked: true });
    expect(listActivity('MIGR', b.id).some(x => x.field === 'end')).toBe(true);
    // Déverrouillé, le jalon suit à son tour : le jour de la fin de B (MS Project).
    updateTask('MIGR', a.id, { start: '2026-10-05', end: '2026-10-14' });
    expect(getBoard('MIGR').tasks.find(x => x.id === m.id)).toMatchObject({ start: '2026-10-14' });
    updateTask('MIGR', m.id, { locked: false });
    expect(getBoard('MIGR').tasks.find(x => x.id === m.id)).toMatchObject({ start: '2026-10-16', end: '2026-10-16' });
  });

  it('deletes the Google tasks the user owns in a deleted branch, and reports the others', () => {
    const mine = gas.addGTask(paulLists().migr, { title: 'Mienne' });
    const anns = gas.addGTask(gas.addTaskList(ANN, 'migr'), { title: 'D\'Ann' });
    gas.as(ANN);
    syncGoogleTasks();
    gas.as(PAUL);
    syncGoogleTasks();
    const lot = createTask('MIGR', { title: 'Lot' });
    const tasks = tasksOf('MIGR');
    const pauls = tasks.find(t => t.title === 'Mienne')!;
    const annsRow = tasks.find(t => t.title === 'D\'Ann')!;
    moveTask('MIGR', pauls.id, lot.id);
    moveTask('MIGR', annsRow.id, lot.id);

    const res = deleteTask('MIGR', lot.id);
    expect(res.ids).toHaveLength(3);
    expect(res.googleTasksDeleted).toBe(1);
    expect(res.googleTasksLeft).toEqual([{ id: annsRow.id, title: 'D\'Ann', tasksAccount: ANN, reason: 'other-account' }]);
    expect(gas.gtask(PAUL, mine.id)!.deleted).toBe(true);
    expect(gas.gtask(ANN, anns.id)!.deleted).toBeUndefined();

    // Ni Paul ni Ann ne la réimportent.
    expect(syncGoogleTasks().created).toBe(0);
    gas.as(ANN);
    expect(syncGoogleTasks().created).toBe(0);
  });

  it('a second user\'s sync leaves the first user\'s tasks alone', () => {
    const g = gas.addGTask(paulLists().migr, { title: 'De Paul' });
    gas.as(PAUL);
    syncGoogleTasks();
    tick();
    // Paul la termine dans Google, mais c'est Ann qui synchronise.
    Object.assign(g, { status: 'completed', updated: new Date().toISOString() });
    gas.addGTask(gas.addTaskList(ANN, 'Migration'), { title: 'D\'Ann' });
    tick();
    gas.as(ANN);
    const res = syncGoogleTasks();
    expect(res).toMatchObject({ created: 1, closedInApp: 0, closedInGoogle: 0 });
    const tasks = tasksOf('MIGR');
    expect(tasks.find(t => t.title === 'De Paul')).toMatchObject({ state: 'Not started', tasksAccount: PAUL });
    expect(tasks.find(t => t.title === 'D\'Ann')).toMatchObject({ tasksAccount: ANN, owners: [{ name: ANN, email: ANN }] });
  });

  it('installs one trigger per user, run as that user', () => {
    gas.as(PAUL);
    expect(getTasksAutoSync()).toBe(false);
    expect(setTasksAutoSync(true)).toBe(true);
    expect(setTasksAutoSync(true)).toBe(true);
    expect(gas.triggers.get(PAUL)).toEqual([expect.objectContaining({ handler: TASKS_TRIGGER_HANDLER, minutes: 30 })]);
    gas.as(ANN);
    expect(getTasksAutoSync()).toBe(false);
    gas.as(PAUL);
    expect(setTasksAutoSync(false)).toBe(false);
    gas.as('stranger@corp.com');
    expect(() => setTasksAutoSync(true)).toThrow();
    gas.as(PAUL);
    gas.addGTask(paulLists().migr, { title: 'Par le déclencheur' });
    syncGoogleTasksTrigger();
    expect(tasksOf('MIGR').map(t => t.title)).toEqual(['Par le déclencheur']);
  });

  it('lists Google tasks of other lists in « À trier », and files one under a lot', () => {
    const { perso } = paulLists();
    const assigned = gas.addGTask(perso, { title: 'Relire le doc', due: '2026-10-22T00:00:00.000Z', webViewLink: 'https://docs.google.com/d/1' });
    gas.addGTask(perso, { title: 'Déjà fait', status: 'completed' });
    gas.addGTask(perso, { title: 'Courses' });
    gas.as(PAUL);
    const lot = createTask('MIGR', { title: 'Lot 1' });
    expect(syncGoogleTasks()).toMatchObject({ created: 0, inbox: 2 });

    const inbox = listInbox();
    expect(inbox.tasks.map(t => t.title)).toEqual(['Relire le doc', 'Courses']);
    expect(inbox.tasks[0]).toMatchObject({ listTitle: 'Perso', due: '2026-10-22', sourceUrl: 'https://docs.google.com/d/1' });
    // Seulement les projets où Paul peut écrire.
    expect(inbox.projects).toEqual([{ code: 'MIGR', name: 'Migration', color: expect.any(String), lots: [{ id: lot.id, title: 'Lot 1' }], targets: [{ id: lot.id, title: 'Lot 1', path: '' }] }]);

    const filed = fileInboxTask(perso.id, assigned.id, 'MIGR', lot.id);
    expect(filed).toMatchObject({ parentId: lot.id, title: 'Relire le doc', due: '2026-10-22', googleTaskLinked: true, tasksAccount: PAUL, owners: [{ name: 'Paul', email: PAUL }] });
    expect(() => fileInboxTask(perso.id, assigned.id, 'MIGR', '')).toThrow(/déjà rangée/);
    expect(listInbox().tasks.map(t => t.title)).toEqual(['Courses']);
    // Gardée par la synchro, sans doublon : terminée dans Google → terminée dans l'app.
    tick();
    Object.assign(assigned, { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ created: 0, closedInApp: 1, inbox: 1 });
    // Le titre d'une tâche venue d'une autre liste n'est jamais touché.
    expect(gas.gtask(PAUL, assigned.id)!.title).toBe('Relire le doc');
  });

  it('attaches a Google task of « À trier » to an existing task, which stays master of its title', () => {
    const perso = gas.addTaskList(PAUL, 'Perso');
    const g = gas.addGTask(perso, { title: 'Relire le doc (assignée)', notes: 'cf. section 3', due: '2026-10-22T00:00:00.000Z', webViewLink: 'https://docs.google.com/d/1' });
    gas.as(PAUL);
    const lot = createTask('MIGR', { title: 'Lot 1' });
    const task = createTask('MIGR', { title: 'Relire le doc', parentId: lot.id });
    const done = createTask('MIGR', { title: 'Finie', parentId: lot.id });
    updateTask('MIGR', done.id, { state: 'Done' });
    tick();

    // Proposées : les tâches ouvertes, avec leur chemin ; pas les terminées.
    const [migr] = listInbox().projects;
    expect(migr.targets).toEqual([{ id: lot.id, title: 'Lot 1', path: '' }, { id: task.id, title: 'Relire le doc', path: 'Lot 1' }]);

    const res = attachInboxTask(perso.id, g.id, 'MIGR', task.id);
    expect(res).toMatchObject({ replacedCopy: false, warnings: [] });
    expect(res.task).toMatchObject({ id: task.id, title: 'Relire le doc', due: '2026-10-22', googleTaskLinked: true, tasksAccount: PAUL, sourceUrl: 'https://docs.google.com/d/1' });
    expect(listInbox().tasks).toEqual([]);
    // Les notes Google vont en commentaire, le rattachement dans l'Activité.
    const activity = listActivity('MIGR', task.id);
    expect(activity.some(a => a.kind === 'comment' && a.text === 'cf. section 3')).toBe(true);
    expect(activity.some(a => a.field === 'gtaskLinked' && a.after === 'Relire le doc (assignée)')).toBe(true);
    // Une seule tâche Google par tâche.
    const other = gas.addGTask(perso, { title: 'Autre' });
    expect(() => attachInboxTask(perso.id, other.id, 'MIGR', task.id)).toThrow(/déjà liée/);
    expect(() => attachInboxTask(perso.id, other.id, 'MIGR', done.id)).toThrow(/terminée/);

    // Suivie par la synchro : ni doublon, ni copie poussée dans « MyAssistant », ni renommage.
    tick();
    expect(syncGoogleTasks()).toMatchObject({ created: 0, pushed: 0, updatedInGoogle: 0 });
    expect(gas.gtask(PAUL, g.id)!.title).toBe('Relire le doc (assignée)');
    tick();
    Object.assign(g, { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ closedInApp: 1 });
    expect(tasksOf('MIGR').find(t => t.id === task.id)!.state).toBe('Done');
  });

  it('replaces the copy the app pushed to « MyAssistant » when attaching to that task', () => {
    gas.as(PAUL);
    const task = createTask('MIGR', { title: 'Préparer le COPIL', owners: [{ name: 'Paul', email: PAUL }], due: '2026-10-30' });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ pushed: 1 });
    const out = (gas.taskLists.get(PAUL) || []).find(l => l.title === OUT_LIST_TITLE)!;
    const copy = out.items[0];
    // Une tâche assignée depuis un espace Chat, qui parle de la même chose.
    const perso = gas.addTaskList(PAUL, 'Perso');
    const g = gas.addGTask(perso, { title: 'COPIL', due: '2026-10-28T00:00:00.000Z' });
    tick();

    expect(listInbox().projects[0].targets.map(t => t.id)).toEqual([task.id]);
    const res = attachInboxTask(perso.id, g.id, 'MIGR', task.id);
    expect(res).toMatchObject({ replacedCopy: true, task: { due: '2026-10-30', googleTaskLinked: true } });
    expect(gas.gtask(PAUL, copy.id)!.deleted).toBe(true);
    tick();
    expect(syncGoogleTasks()).toMatchObject({ created: 0, pushed: 0, inbox: 0 });
  });

  it('lets a user dismiss a task from « À trier », for them only', () => {
    const perso = gas.addTaskList(PAUL, 'Perso');
    const g = gas.addGTask(perso, { title: 'Perso seulement' });
    gas.as(PAUL);
    dismissInboxTask(perso.id, g.id);
    expect(listInbox().tasks).toEqual([]);
    expect(syncGoogleTasks().inbox).toBe(0);
    gas.as(ANN);
    gas.addGTask(gas.addTaskList(ANN, 'Perso'), { title: 'D\'Ann' });
    expect(listInbox().tasks.map(t => t.title)).toEqual(['D\'Ann']);
  });

  it('closes Google Tasks to a user who is only a viewer everywhere', () => {
    const perso = gas.addTaskList(VERA, 'Perso');
    const g = gas.addGTask(perso, { title: 'Perso de Vera' });
    gas.as(VERA);
    expect(() => syncGoogleTasks()).toThrow(/éditeur d'aucun projet/);
    expect(() => listInbox()).toThrow(/éditeur d'aucun projet/);
    expect(() => dismissInboxTask(perso.id, g.id)).toThrow(/éditeur d'aucun projet/);
    expect(() => setTasksAutoSync(true)).toThrow(/éditeur d'aucun projet/);
    expect(gas.triggers.get(VERA) || []).toEqual([]);
    // Couper la synchro reste permis.
    expect(setTasksAutoSync(false)).toBe(false);
  });

  it('removes the trigger of a user who became a viewer everywhere instead of failing', () => {
    gas.as(PAUL);
    setTasksAutoSync(true);
    gas.as(ANN);
    saveMember('MIGR', { email: PAUL, role: 'viewer' });
    gas.as(PAUL);
    expect(() => syncGoogleTasksTrigger()).not.toThrow();
    expect(getTasksAutoSync()).toBe(false);
  });

  it('only syncs on weekdays from 7:00 to 20:00 when run by the trigger', () => {
    gas.as(PAUL);
    setTasksAutoSync(true);
    gas.addGTask(paulLists().migr, { title: 'Samedi' });
    vi.setSystemTime(Date.parse('2026-10-17T10:00:00')); // samedi
    syncGoogleTasksTrigger();
    vi.setSystemTime(Date.parse('2026-10-12T21:00:00')); // lundi soir
    syncGoogleTasksTrigger();
    expect(tasksOf('MIGR')).toEqual([]);
    vi.setSystemTime(Date.parse('2026-10-13T07:00:00'));
    syncGoogleTasksTrigger();
    expect(tasksOf('MIGR').map(t => t.title)).toEqual(['Samedi']);
    expect([inSyncHours(5, 19), inSyncHours(5, 20), inSyncHours(1, 6), inSyncHours(7, 10)]).toEqual([true, false, false, false]);
  });

  it('sets an older 15-minute trigger to 30 minutes on its next run', () => {
    gas.as(PAUL);
    gas.triggers.set(PAUL, [{ id: 'old', handler: TASKS_TRIGGER_HANDLER, minutes: 15 }]);
    syncGoogleTasksTrigger();
    expect(gas.triggers.get(PAUL)).toEqual([expect.objectContaining({ handler: TASKS_TRIGGER_HANDLER, minutes: 30 })]);
  });

  it('does not lock the project when the sync has nothing to write', () => {
    gas.as(PAUL);
    const { migr } = paulLists();
    gas.addGTask(migr, { title: 'Une fois' });
    syncGoogleTasks();
    const lock = vi.spyOn(LockService, 'getScriptLock');
    expect(syncGoogleTasks()).toMatchObject({ created: 0 });
    expect(lock).not.toHaveBeenCalled();
    gas.addGTask(migr, { title: 'Deux' });
    expect(syncGoogleTasks()).toMatchObject({ created: 1 });
    expect(lock).toHaveBeenCalled();
  });

  it('refuses to file into a project where the user is only a viewer', () => {
    const perso = gas.addTaskList(PAUL, 'Perso');
    const g = gas.addGTask(perso, { title: 'x' });
    gas.as(PAUL);
    expect(() => fileInboxTask(perso.id, g.id, 'DATA', '')).toThrow(/lecteur/);
  });

  it('pushes the user\'s open leaf tasks to one « MyAssistant » list, the app keeping title and due date', () => {
    gas.as(PAUL);
    const paul = [{ name: 'Paul', email: PAUL }];
    const lot = createTask('MIGR', { title: 'Lot 1', owners: paul });
    const leaf = createTask('MIGR', { title: 'Relancer le fournisseur', parentId: lot.id, owners: paul, due: '2026-10-20', description: 'voir contrat' });
    createTask('MIGR', { title: 'Pas à moi', owners: [{ name: 'Ann', email: ANN }] });
    const done = createTask('MIGR', { title: 'Finie', owners: paul });
    updateTask('MIGR', done.id, { state: 'Done' });
    tick();

    expect(syncGoogleTasks()).toMatchObject({ pushed: 1, created: 0, inbox: 0 });
    const out = (gas.taskLists.get(PAUL) || []).find(l => l.title === OUT_LIST_TITLE)!;
    expect(out.items).toEqual([expect.objectContaining({ title: '[MIGR] Relancer le fournisseur', notes: 'voir contrat', due: '2026-10-20T00:00:00.000Z' })]);
    const row = tasksOf('MIGR').find(t => t.id === leaf.id)!;
    expect(row).toMatchObject({ googleTaskLinked: true, tasksAccount: PAUL, sourceUrl: '' });
    // Second passage : rien de neuf, et la tâche poussée n'arrive pas dans « À trier ».
    expect(syncGoogleTasks()).toMatchObject({ pushed: 0, updatedInGoogle: 0, created: 0, inbox: 0 });

    // Renommée et replanifiée dans l'app → suivie dans Google.
    tick();
    updateTask('MIGR', leaf.id, { title: 'Relancer le fournisseur X', due: '2026-10-25' });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ updatedInGoogle: 1 });
    expect(out.items[0]).toMatchObject({ title: '[MIGR] Relancer le fournisseur X', due: '2026-10-25T00:00:00.000Z' });

    // Terminée sur le téléphone → terminée dans l'app, sans perdre son lien d'origine.
    tick();
    Object.assign(out.items[0], { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ closedInApp: 1 });
    expect(tasksOf('MIGR').find(t => t.id === leaf.id)).toMatchObject({ state: 'Done', sourceUrl: '' });

    // Une tâche ajoutée directement dans la liste « MyAssistant » attend dans « À trier ».
    gas.addGTask(out, { title: 'Notée sur le téléphone' });
    expect(listInbox().tasks.map(t => t.title)).toEqual(['Notée sur le téléphone']);
  });

  it('finds the « MyAssistant » list again after it is renamed', () => {
    gas.as(PAUL);
    createTask('MIGR', { title: 'A', owners: [{ name: 'Paul', email: PAUL }] });
    syncGoogleTasks();
    const out = (gas.taskLists.get(PAUL) || []).find(l => l.title === OUT_LIST_TITLE)!;
    out.title = 'Boulot';
    tick();
    createTask('MIGR', { title: 'B', owners: [{ name: 'Paul', email: PAUL }] });
    expect(syncGoogleTasks()).toMatchObject({ pushed: 1, inbox: 0 });
    expect(gas.taskLists.get(PAUL)!.map(l => l.title)).toEqual(['Boulot']);
    expect(out.items.map(i => i.title)).toEqual(['[MIGR] A', '[MIGR] B']);
  });

  it('removes an imported task from the project without touching Google, for good', () => {
    const { migr } = paulLists();
    const g = gas.addGTask(migr, { title: 'Pas pour ce projet' });
    gas.as(PAUL);
    syncGoogleTasks();
    const [task] = tasksOf('MIGR');
    const res = deleteTask('MIGR', task.id, true);
    expect(res).toEqual({ ids: [task.id], googleTasksDeleted: 0, googleTasksLeft: [] });
    expect(gas.gtask(PAUL, g.id)!.deleted).toBeUndefined();
    expect(tasksOf('MIGR')).toEqual([]);
    // Jamais réimportée dans MIGR, mais de retour dans « À trier » pour la ranger ailleurs.
    expect(syncGoogleTasks()).toMatchObject({ created: 0, inbox: 1 });
    expect(listInbox().tasks.map(t => t.title)).toEqual(['Pas pour ce projet']);
    gas.as(ANN);
    saveMember('DATA', { email: PAUL, role: 'editor' });
    gas.as(PAUL);
    const filed = fileInboxTask(migr.id, g.id, 'DATA', '');
    expect(filed).toMatchObject({ title: 'Pas pour ce projet', googleTaskLinked: true });
    expect(listInbox().tasks).toEqual([]);
    expect(syncGoogleTasks()).toMatchObject({ created: 0, inbox: 0 });
    expect(tasksOf('MIGR')).toEqual([]);
    expect(listInbox().tasks).toEqual([]);
  });
});

describe('trash', () => {
  it('restores a deleted card with the subtasks deleted with it, not those deleted before', () => {
    gas.as(PAUL);
    const lot = createTask('MIGR', { title: 'Lot' });
    const a = createTask('MIGR', { title: 'A', parentId: lot.id });
    const b = createTask('MIGR', { title: 'B', parentId: lot.id });
    const a1 = createTask('MIGR', { title: 'A1', parentId: a.id });
    tick();
    deleteTask('MIGR', b.id);
    tick();
    deleteTask('MIGR', lot.id);
    expect(listTrash('MIGR').map(e => [e.title, e.subtasks, e.deletedBy])).toEqual([['Lot', 2, PAUL], ['B', 0, PAUL]]);

    tick();
    gas.as(ANN);
    const res = restoreTask('MIGR', lot.id);
    expect(res).toEqual({ ids: [lot.id, a.id, a1.id], movedToRoot: false, unlinked: 0 });
    expect(tasksOf('MIGR').map(t => t.title).sort()).toEqual(['A', 'A1', 'Lot']);
    // B, supprimée seule avant, reste dans la corbeille ; restaurée, elle revient sous Lot.
    expect(listTrash('MIGR')).toMatchObject([{ title: 'B', parentTitle: 'Lot' }]);
    restoreTask('MIGR', b.id);
    expect(tasksOf('MIGR').find(t => t.id === b.id)).toMatchObject({ parentId: lot.id });
    expect(listTrash('MIGR')).toEqual([]);
    expect(listActivity('MIGR', lot.id).some(i => i.field === 'restored' && i.by === ANN)).toBe(true);
  });

  it('brings a card back to the root when its parent is gone', () => {
    gas.as(PAUL);
    const lot = createTask('MIGR', { title: 'Lot' });
    const a = createTask('MIGR', { title: 'A', parentId: lot.id });
    tick();
    deleteTask('MIGR', a.id);
    tick();
    deleteTask('MIGR', lot.id);
    expect(listTrash('MIGR').find(e => e.id === a.id)).toMatchObject({ parentTitle: '' });
    expect(restoreTask('MIGR', a.id).movedToRoot).toBe(true);
    expect(tasksOf('MIGR')).toMatchObject([{ id: a.id, parentId: '' }]);
    expect(() => restoreTask('MIGR', a.id)).toThrow(/corbeille/);
  });

  it('keeps a link to a deleted predecessor hidden, and brings it back with the restore', () => {
    gas.as(PAUL);
    const a = createTask('MIGR', { title: 'A' });
    const c = createTask('MIGR', { title: 'C' });
    const b = createTask('MIGR', { title: 'B', dependencies: [a.id + ':FS-3', c.id] });
    tick();
    deleteTask('MIGR', a.id);
    // La fiche n'envoie que les liens qu'elle montre : celui vers A, dans la corbeille, reste en feuille.
    updateTask('MIGR', b.id, { dependencies: [c.id + ':SS'] });
    expect(tasksOf('MIGR').find(t => t.id === b.id)!.dependencies).toEqual([c.id + ':SS', a.id + ':FS-3']);
    restoreTask('MIGR', a.id);
    expect(tasksOf('MIGR').find(t => t.id === b.id)!.dependencies).toEqual([c.id + ':SS', a.id + ':FS-3']);
    // Retiré à la main, le lien vers une tâche présente part bien.
    updateTask('MIGR', b.id, { dependencies: [c.id + ':SS'] });
    expect(tasksOf('MIGR').find(t => t.id === b.id)!.dependencies).toEqual([c.id + ':SS']);
  });

  it('drops a link to a task that no longer exists at all when the card is saved', () => {
    gas.as(PAUL);
    const c = createTask('MIGR', { title: 'C' });
    const b = createTask('MIGR', { title: 'B', dependencies: [c.id, 'T-gone'] });
    updateTask('MIGR', b.id, { dependencies: [c.id] });
    expect(tasksOf('MIGR').find(t => t.id === b.id)!.dependencies).toEqual([c.id]);
  });

  it('is for editors only', () => {
    gas.as(PAUL);
    const a = createTask('MIGR', { title: 'A' });
    deleteTask('MIGR', a.id);
    gas.as(VERA);
    expect(() => listTrash('MIGR')).toThrow(/Lecture seule/);
    expect(() => restoreTask('MIGR', a.id)).toThrow(/Lecture seule/);
  });

  it('unlinks the Google tasks deleted with the card, so the sync pushes them again', () => {
    const mine = gas.addGTask(paulLists().migr, { title: 'Mienne' });
    const anns = gas.addGTask(gas.addTaskList(ANN, 'migr'), { title: 'D\'Ann' });
    gas.as(ANN);
    syncGoogleTasks();
    gas.as(PAUL);
    syncGoogleTasks();
    const lot = createTask('MIGR', { title: 'Lot' });
    const tasks = tasksOf('MIGR');
    const pauls = tasks.find(t => t.title === 'Mienne')!;
    const annsRow = tasks.find(t => t.title === 'D\'Ann')!;
    moveTask('MIGR', pauls.id, lot.id);
    moveTask('MIGR', annsRow.id, lot.id);
    tick();
    deleteTask('MIGR', lot.id);
    expect(gas.gtask(PAUL, mine.id)!.deleted).toBe(true);

    tick();
    expect(restoreTask('MIGR', lot.id)).toMatchObject({ unlinked: 1 });
    const back = tasksOf('MIGR');
    expect(back.find(t => t.id === pauls.id)).toMatchObject({ tasksAccount: '', googleTaskLinked: false });
    // La tâche d'Ann n'avait pas été supprimée : son lien reste.
    expect(gas.gtask(ANN, anns.id)!.deleted).toBeUndefined();
    expect(back.find(t => t.id === annsRow.id)).toMatchObject({ tasksAccount: ANN, googleTaskLinked: true });
  });

  it('keeps the Google link of a card removed from the project', () => {
    const g = gas.addGTask(paulLists().migr, { title: 'Pas pour ce projet' });
    gas.as(PAUL);
    syncGoogleTasks();
    const [task] = tasksOf('MIGR');
    tick();
    deleteTask('MIGR', task.id, true);
    tick();
    expect(restoreTask('MIGR', task.id).unlinked).toBe(0);
    expect(tasksOf('MIGR')[0]).toMatchObject({ id: task.id, tasksAccount: PAUL, googleTaskLinked: true });
    expect(gas.gtask(PAUL, g.id)!.deleted).toBeUndefined();
    expect(syncGoogleTasks()).toMatchObject({ created: 0, inbox: 0 });
  });
});
