import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfig } from '@myassistant/core';
import { FakeGas, FakeTaskList } from './fake-gas';
import { createProject, install, saveMember, saveUser } from './workspace';
import { createTask, deleteTask, getBoard, listActivity, moveTask, updateTask } from './tasks';
import { TASKS_TRIGGER_HANDLER, getTasksAutoSync, setTasksAutoSync, syncGoogleTasks, syncGoogleTasksTrigger } from './gtasks-sync';

const ANN = 'ann@corp.com'; // admin global, donc admin de tous les projets
const PAUL = 'paul@corp.com'; // éditeur de MIGR, lecteur de DATA
const VERA = 'vera@corp.com'; // lectrice de MIGR

let gas: FakeGas;
let clock = Date.parse('2026-10-12T08:00:00.000Z');
const tick = () => vi.setSystemTime((clock += 60000));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock = Date.parse('2026-10-12T08:00:00.000Z');
  vi.setSystemTime(clock);
  gas = new FakeGas();
  gas.install();
  gas.as(ANN);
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
    const result = syncGoogleTasks();
    expect(result.created).toBe(0);
    expect(result.ignoredLists).toEqual(['Migration']);
    gas.as(PAUL);
    gas.addGTask(gas.addTaskList(PAUL, 'Équipe données'), { title: 'y' });
    expect(syncGoogleTasks().ignoredLists).toEqual(['Équipe données']);
    gas.as(ANN);
    expect(tasksOf('MIGR')).toEqual([]);
    expect(tasksOf('DATA')).toEqual([]);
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

  it('creates the next occurrence of a recurring task, and its Google task', () => {
    const { migr } = paulLists();
    gas.addGTask(migr, { title: 'Weekly report', due: '2026-10-12T00:00:00.000Z' });
    gas.as(PAUL);
    syncGoogleTasks();
    const tag = 'G-1';
    const [t] = tasksOf('MIGR').filter(x => x.googleTaskLinked);
    tick();
    updateTask('MIGR', t.id, { frequency: 'Weekly', tags: [tag] });
    tick();
    const res = updateTask('MIGR', t.id, { state: 'Done' });
    expect(res.task.state).toBe('Done');
    expect(res.next).toMatchObject({
      title: 'Weekly report', due: '2026-10-19', state: 'Not started', frequency: 'Weekly', tags: [tag], inPlanning: false,
      owners: [{ name: 'Paul', email: PAUL }], googleTaskLinked: true, tasksAccount: PAUL, source: 'Google Tasks'
    });
    const created = migr.items.filter(i => i.title === 'Weekly report' && i.status === 'needsAction');
    expect(created).toHaveLength(1);
    expect(created[0].due).toBe('2026-10-19T00:00:00.000Z');
    // L'occurrence est déjà liée : la synchro ne la réimporte pas.
    expect(syncGoogleTasks().created).toBe(0);

    // Une tâche récurrente terminée dans Google reçoit aussi son occurrence suivante.
    tick();
    const g2 = migr.items.find(i => i.id === created[0].id)!;
    Object.assign(g2, { status: 'completed', updated: new Date().toISOString() });
    tick();
    expect(syncGoogleTasks()).toMatchObject({ closedInApp: 1, nextOccurrences: 1 });
    expect(tasksOf('MIGR').filter(x => x.title === 'Weekly report').map(x => x.due).sort()).toEqual(['2026-10-12', '2026-10-19', '2026-10-26']);
  });

  it('keeps the parent of a recurring sub-task', () => {
    gas.as(PAUL);
    const lot = createTask('MIGR', { title: 'Lot 1', origin: 'gantt' });
    const sub = createTask('MIGR', { title: 'Point hebdo', parentId: lot.id, frequency: 'Weekly', due: '2026-10-12' });
    const res = updateTask('MIGR', sub.id, { state: 'Done' });
    expect(res.next).toMatchObject({ parentId: lot.id, inPlanning: false, due: '2026-10-19', googleTaskLinked: false });
    // Pas de doublon si on rouvre puis retermine.
    updateTask('MIGR', sub.id, { state: 'In progress' });
    expect(updateTask('MIGR', sub.id, { state: 'Done' }).next).toBeUndefined();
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
    expect(gas.triggers.get(PAUL)).toEqual([expect.objectContaining({ handler: TASKS_TRIGGER_HANDLER, minutes: 15 })]);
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
});
