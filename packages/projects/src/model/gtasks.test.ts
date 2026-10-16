import { describe, expect, it } from 'vitest';
import {
  GoogleTaskLite, LinkedTaskLite, PushRow, gtaskSourceId, gtaskSourceUrl, importedTask, inboxTasks, matchKey, matchLists, nextSourceUrl,
  ownsLinkedTask, parseGtaskSourceId, planProjectSync, planPush
} from './gtasks';

const ME = 'paul@corp.com';

function gtask(fields: Partial<GoogleTaskLite> & { id: string }): GoogleTaskLite {
  return { listId: 'L1', listTitle: 'Migration', title: 'Task ' + fields.id, notes: '', due: '', completed: false, updated: '2026-10-10T10:00:00.000Z', sourceUrl: '', ...fields };
}

function row(fields: Partial<LinkedTaskLite> & { id: string }): LinkedTaskLite {
  return { sourceId: '', done: false, updatedAt: '2026-10-10T09:00:00.000Z', sourceUrl: '', deleted: false, tasksAccount: ME, ...fields };
}

const base = { projectCode: 'MIGR', account: ME, byList: { L1: 'MIGR' }, elsewhere: new Set<string>() };

describe('matchLists', () => {
  const projects = [{ code: 'MIGR', name: 'Migration' }, { code: 'DATA', name: 'Équipe Données' }, { code: 'OPS', name: 'Data' }];
  it('matches a list to a project by name or code, ignoring case and accents', () => {
    const m = matchLists([
      { id: 'a', title: ' migration ' }, { id: 'b', title: 'EQUIPE   DONNEES' }, { id: 'c', title: 'ops' }, { id: 'd', title: 'Perso' }, { id: 'e', title: 'data' }
    ], projects);
    expect(m.byList).toEqual({ a: 'MIGR', b: 'DATA', c: 'OPS' });
    expect(m.ignored).toEqual(['Perso']);
    // « data » est le code de DATA et le nom de OPS : ambigu, ignoré.
    expect(m.ambiguous).toEqual(['data']);
  });
  it('normalizes keys', () => {
    expect(matchKey('  Équipe  Données ')).toBe('equipe donnees');
  });
});

describe('planProjectSync', () => {
  it('imports open unknown tasks of the project lists only', () => {
    const plan = planProjectSync({
      ...base,
      tasks: [gtask({ id: '1' }), gtask({ id: '2', completed: true }), gtask({ id: '3', listId: 'L2' }), gtask({ id: '4', title: '  ' })],
      rows: []
    });
    expect(plan.toCreate.map(t => t.id)).toEqual(['1']);
  });

  it('never reimports a deleted task, nor one linked in another project', () => {
    const plan = planProjectSync({
      ...base,
      tasks: [gtask({ id: '1' }), gtask({ id: '2' })],
      rows: [row({ id: 'T1', sourceId: gtaskSourceId('L1', '1'), deleted: true })],
      elsewhere: new Set([gtaskSourceId('L1', '2')])
    });
    expect(plan.toCreate).toEqual([]);
    expect(plan.appUpdates).toEqual([]);
  });

  it('lets the most recently modified side win on done / open', () => {
    const plan = planProjectSync({
      ...base,
      tasks: [
        gtask({ id: '1', completed: true, updated: '2026-10-10T10:00:00.000Z' }),
        gtask({ id: '2', completed: false, updated: '2026-10-10T08:00:00.000Z' })
      ],
      rows: [
        row({ id: 'T1', sourceId: gtaskSourceId('L1', '1') }),
        row({ id: 'T2', sourceId: gtaskSourceId('L1', '2'), done: true })
      ]
    });
    expect(plan.appUpdates).toEqual([{ id: 'T1', done: true }]);
    expect(plan.googleUpdates).toEqual([{ listId: 'L1', taskId: '2', done: true }]);
  });

  it('keeps syncing a linked task whose list no longer matches the project', () => {
    const plan = planProjectSync({
      ...base,
      byList: {},
      tasks: [gtask({ id: '1', listId: 'L9', completed: true })],
      rows: [row({ id: 'T1', sourceId: gtaskSourceId('L9', '1') })]
    });
    expect(plan.appUpdates).toEqual([{ id: 'T1', done: true }]);
  });

  it('ignores rows linked to another account and claims unclaimed ones', () => {
    const plan = planProjectSync({
      ...base,
      tasks: [gtask({ id: '1', completed: true, sourceUrl: 'https://mail.google.com/x' }), gtask({ id: '2', completed: true })],
      rows: [
        row({ id: 'T1', sourceId: gtaskSourceId('L1', '1'), tasksAccount: '' }),
        row({ id: 'T2', sourceId: gtaskSourceId('L1', '2'), tasksAccount: 'ann@corp.com' })
      ]
    });
    expect(plan.accountUpdates).toEqual(['T1']);
    expect(plan.urlUpdates).toEqual([{ id: 'T1', sourceUrl: 'https://mail.google.com/x' }]);
    expect(plan.appUpdates).toEqual([{ id: 'T1', done: true }]);
    expect(plan.toCreate).toEqual([]);
  });
});

describe('helpers', () => {
  it('parses the GTASK sourceId', () => {
    expect(parseGtaskSourceId(gtaskSourceId('L1', 'abc:def'))).toEqual({ listId: 'L1', taskId: 'abc:def' });
    expect(parseGtaskSourceId('MEET:1')).toBeNull();
  });
  it('prefers the e-mail link, then the assignment, then the task', () => {
    expect(gtaskSourceUrl({ links: [{ type: 'email', link: 'm' }], webViewLink: 'w' })).toBe('m');
    expect(gtaskSourceUrl({ assignmentInfo: { linkToTask: 'a' }, webViewLink: 'w' })).toBe('a');
    expect(gtaskSourceUrl({ webViewLink: 'w' })).toBe('w');
  });
  it('only the tasks account may modify the Google task', () => {
    expect(ownsLinkedTask('Paul@corp.com', ME)).toBe(true);
    expect(ownsLinkedTask('ann@corp.com', ME)).toBe(false);
    expect(ownsLinkedTask('', ME)).toBe(true);
  });
  it('keeps an e-mail origin for the next occurrence, replaces an old task link', () => {
    expect(nextSourceUrl('https://mail.google.com/x', 'https://tasks.google.com/task/2')).toBe('https://mail.google.com/x');
    expect(nextSourceUrl('https://tasks.google.com/task/1', 'https://tasks.google.com/task/2')).toBe('https://tasks.google.com/task/2');
  });
  it('turns a Google task into an off-planning project task owned by the user', () => {
    const t = importedTask(gtask({ id: '1', notes: 'n', due: '2026-10-20T00:00:00.000Z', sourceUrl: 'u' }), { name: 'Paul', email: ME }, 3);
    expect(t).toMatchObject({
      title: 'Task 1', description: 'n', due: '2026-10-20', inPlanning: false, source: 'Google Tasks',
      sourceId: 'GTASK:L1:1', sourceUrl: 'u', tasksAccount: ME, owner: 'Paul', ownerPeople: [{ name: 'Paul', email: ME }], order: 3
    });
  });
});

describe('inboxTasks / planPush', () => {
  const g = (over: Partial<GoogleTaskLite>): GoogleTaskLite => ({
    listId: 'L1', listTitle: 'Perso', id: 'g1', title: 'T', notes: '', due: '', completed: false, updated: '', sourceUrl: '', ...over
  });

  it('keeps open, unknown, not dismissed tasks of lists without a project', () => {
    const tasks = [g({ id: 'a' }), g({ id: 'b', completed: true }), g({ id: 'c' }), g({ id: 'd' }), g({ id: 'e', listId: 'L2' }), g({ id: 'f', title: ' ' })];
    const out = inboxTasks(tasks, { L2: 'MIGR' }, new Set([gtaskSourceId('L1', 'c')]), new Set([gtaskSourceId('L1', 'd')]));
    expect(out.map(t => t.id)).toEqual(['a']);
  });

  const row = (over: Partial<PushRow>): PushRow => ({
    id: 'T1', title: 'A', description: '', due: '', done: false, deleted: false, sourceId: '', tasksAccount: '', mine: true, hasChildren: false, ...over
  });

  it('inserts own open leaves only, and patches title or due of tasks it pushed', () => {
    const plan = planPush({
      code: 'MIGR', account: 'p@x', outListId: 'OUT',
      rows: [
        row({ id: 'new', due: '2026-10-20', description: 'd' }),
        row({ id: 'parent', hasChildren: true }),
        row({ id: 'other', mine: false }),
        row({ id: 'done', done: true }),
        row({ id: 'renamed', title: 'B', sourceId: gtaskSourceId('OUT', 'g1'), tasksAccount: 'p@x' }),
        row({ id: 'same', title: 'C', sourceId: gtaskSourceId('OUT', 'g2'), tasksAccount: 'p@x' }),
        row({ id: 'assigned', title: 'D', sourceId: gtaskSourceId('L1', 'g3'), tasksAccount: 'p@x' }),
        row({ id: 'anns', title: 'E', sourceId: gtaskSourceId('OUT', 'g4'), tasksAccount: 'ann@x' })
      ],
      tasks: [
        g({ listId: 'OUT', id: 'g1', title: '[MIGR] A' }),
        g({ listId: 'OUT', id: 'g2', title: '[MIGR] C' }),
        g({ listId: 'L1', id: 'g3', title: 'other' }),
        g({ listId: 'OUT', id: 'g4', title: 'x' })
      ]
    });
    expect(plan.toInsert).toEqual([{ id: 'new', title: '[MIGR] A', notes: 'd', due: '2026-10-20' }]);
    expect(plan.toPatch).toEqual([{ listId: 'OUT', taskId: 'g1', title: '[MIGR] B', due: '' }]);
  });
});
