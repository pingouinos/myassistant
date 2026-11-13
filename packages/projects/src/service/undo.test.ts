import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeGas } from './fake-gas';
import { createProject, install, saveMember, saveProjectSettings, saveUser } from './workspace';
import { createTask, getBoard, listActivity, updateTask } from './tasks';
import { tracked, undo } from './undo';
import { getConfig } from '@myassistant/core';

const ANN = 'ann@corp.com';
const PAUL = 'paul@corp.com';
const VERA = 'vera@corp.com';

let gas: FakeGas;
let clock = Date.parse('2026-11-13T10:00:00Z');

/** Chaque écriture a sa propre date de modification, comme en vrai. */
function tick(): void {
  clock += 1000;
  vi.setSystemTime(clock);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  tick();
  gas = new FakeGas();
  gas.install();
  gas.as(ANN);
  gas.deployedBy(ANN);
  const central = gas.createBook('MyAssistant_Data', ANN);
  central.parent = 'shared-drive-folder';
  gas.properties.DATA_SPREADSHEET_ID = central.id;
  getConfig(true);
});

afterEach(() => vi.useRealTimers());

function setUpProject(): string {
  install();
  [PAUL, VERA].forEach(email => saveUser({ email, role: 'member' }));
  createProject({ code: 'migr', name: 'Migration' });
  saveMember('MIGR', { email: PAUL, role: 'editor' });
  saveMember('MIGR', { email: VERA, role: 'editor' });
  saveProjectSettings('MIGR', { workingDays: [1, 2, 3, 4, 5, 6, 7] });
  gas.as(PAUL);
  tick();
  return 'MIGR';
}

const task = (code: string, id: string) => getBoard(code).tasks.find(x => x.id === id);

describe('undo', () => {
  it('puts back a field edit and logs it in the Activity', () => {
    const code = setUpProject();
    const t = createTask(code, { title: 'Recette', origin: 'kanban', priority: 'P2' });
    tick();
    const step = tracked('updateTask', [code, t.id, { title: 'Recette v2', state: 'In progress', priority: 'P0' }]);
    expect(step.undo).toHaveLength(1);
    expect(step.undo[0].before).toMatchObject({ title: 'Recette', state: t.state, priority: 'P2' });
    expect((step.result as { task: { title: string } }).task.title).toBe('Recette v2');
    tick();
    const res = undo(code, step.undo);
    expect(res.done).toBe(true);
    expect(task(code, t.id)).toMatchObject({ title: 'Recette', state: t.state, priority: 'P2' });
    expect(res.written[t.id]).toBe(task(code, t.id)!.updatedAt);
    expect(listActivity(code, t.id).filter(a => a.field === 'title').map(a => [a.before, a.after])).toEqual([['Recette v2', 'Recette'], ['Recette', 'Recette v2']]);
  });

  it('puts back the tasks a Gantt drag rescheduled', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'gantt', start: '2099-03-01', end: '2099-03-10' });
    const b = createTask(code, { title: 'B', origin: 'gantt', dependencies: [a.id], duration: 3 });
    tick();
    const step = tracked('updateTask', [code, a.id, { start: '2099-03-05', end: '2099-03-14' }]);
    expect(task(code, b.id)!.start).toBe('2099-03-15');
    expect(step.undo.map(i => i.id).sort()).toEqual([a.id, b.id].sort());
    tick();
    expect(undo(code, step.undo).done).toBe(true);
    expect(task(code, a.id)).toMatchObject({ start: '2099-03-01', end: '2099-03-10' });
    expect(task(code, b.id)).toMatchObject({ start: b.start, end: b.end });
  });

  it('puts back a move and the planning cascade', () => {
    const code = setUpProject();
    const lot = createTask(code, { title: 'Lot', origin: 'gantt', start: '2099-03-01', end: '2099-03-10' });
    const card = createTask(code, { title: 'Carte', origin: 'kanban' });
    tick();
    const step = tracked('moveTask', [code, card.id, lot.id, null]);
    expect(task(code, card.id)!.parentId).toBe(lot.id);
    tick();
    expect(undo(code, step.undo).done).toBe(true);
    expect(task(code, card.id)!.parentId).toBe('');
  });

  it('puts back a List bulk change in one step', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'kanban', priority: 'P2' });
    const b = createTask(code, { title: 'B', origin: 'kanban', priority: 'P3' });
    tick();
    const step = tracked('updateTasks', [code, [{ id: a.id, input: { priority: 'P0' } }, { id: b.id, input: { priority: 'P0' } }]]);
    expect(step.undo).toHaveLength(2);
    tick();
    undo(code, step.undo);
    expect([task(code, a.id)!.priority, task(code, b.id)!.priority]).toEqual(['P2', 'P3']);
  });

  it('writes nothing when someone changed a card since', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'kanban', priority: 'P2' });
    const b = createTask(code, { title: 'B', origin: 'kanban', priority: 'P2' });
    tick();
    const step = tracked('updateTasks', [code, [{ id: a.id, input: { priority: 'P0' } }, { id: b.id, input: { priority: 'P0' } }]]);
    tick();
    gas.as(VERA);
    updateTask(code, b.id, { title: 'B (Vera)' });
    gas.as(PAUL);
    tick();
    const res = undo(code, step.undo);
    expect(res).toMatchObject({ done: false, conflicts: [{ id: b.id, title: 'B (Vera)', by: VERA }] });
    // Tout ou rien : A n'a pas bougé non plus.
    expect(task(code, a.id)!.priority).toBe('P0');
  });

  it('records nothing for a save that changed nothing', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'kanban' });
    tick();
    expect(tracked('updateTask', [code, a.id, { title: 'A' }]).undo).toEqual([]);
  });

  it('refuses readers and unknown actions', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'kanban' });
    expect(() => tracked('deleteTask', [code, a.id])).toThrow(/inconnue/);
    gas.as(ANN);
    saveMember(code, { email: VERA, role: 'viewer' });
    gas.as(VERA);
    expect(() => tracked('updateTask', [code, a.id, { title: 'X' }])).toThrow(/Lecture seule/);
    expect(() => undo(code, [{ id: a.id, from: '', at: '', before: { title: 'X' } }])).toThrow(/Lecture seule/);
  });

  it('never writes the identity or the Google Tasks link back', () => {
    const code = setUpProject();
    const a = createTask(code, { title: 'A', origin: 'kanban' });
    const at = task(code, a.id)!.updatedAt;
    undo(code, [{ id: a.id, from: '', at, before: { title: 'B', createdBy: 'x@corp.com', sourceId: 'gtask:x', template: true } }]);
    expect(task(code, a.id)).toMatchObject({ title: 'B', createdBy: PAUL, source: '' });
  });
});
