import { describe, expect, it } from 'vitest';
import { GoogleTaskLite, LinkedActionLite, gtaskDueDate, gtaskSourceId, gtaskSourceUrl, planTasksSync, ownsLinkedTask } from './plan';

function task(overrides: Partial<GoogleTaskLite> = {}): GoogleTaskLite {
  return {
    listId: 'L1',
    listTitle: 'Mes tâches',
    id: 'T1',
    title: 'Relancer le fournisseur',
    notes: '',
    due: '',
    completed: false,
    updated: '2026-10-08T10:00:00.000Z',
    sourceUrl: '',
    ...overrides
  };
}

function action(overrides: Partial<LinkedActionLite> = {}): LinkedActionLite {
  return { id: 'ACT-000001', sourceId: gtaskSourceId('L1', 'T1'), done: false, updatedAt: '2026-10-08T09:00:00.000Z', sourceUrl: '', ...overrides };
}

describe('planTasksSync', () => {
  it('imports an open task nobody has seen yet', () => {
    const plan = planTasksSync([task()], []);
    expect(plan.toCreate.map(t => t.id)).toEqual(['T1']);
  });

  it('never imports a task that is already completed', () => {
    expect(planTasksSync([task({ completed: true })], []).toCreate).toEqual([]);
  });

  it('ignores tasks without a title (blank lines in Google Tasks)', () => {
    expect(planTasksSync([task({ title: '  ' })], []).toCreate).toEqual([]);
  });

  it('does not re-import the task of an action deleted in the backlog', () => {
    const plan = planTasksSync([task()], [action({ deleted: true })]);
    expect(plan.toCreate).toEqual([]);
    expect(plan.backlogUpdates).toEqual([]);
    expect(plan.googleUpdates).toEqual([]);
  });

  it('a deleted action does not shadow a live one linked to the same task', () => {
    const plan = planTasksSync([task({ completed: true, updated: '2026-10-09T10:00:00.000Z' })], [action({ id: 'ACT-000009', deleted: true }), action()]);
    expect(plan.backlogUpdates).toEqual([{ actionId: 'ACT-000001', done: true }]);
  });

  it('does not import a linked task twice', () => {
    expect(planTasksSync([task()], [action()]).toCreate).toEqual([]);
  });

  it('closes the action when the task was completed in Google after the last backlog edit', () => {
    const plan = planTasksSync([task({ completed: true, updated: '2026-10-08T11:00:00.000Z' })], [action()]);
    expect(plan.backlogUpdates).toEqual([{ actionId: 'ACT-000001', done: true }]);
    expect(plan.googleUpdates).toEqual([]);
  });

  it('completes the task when the action was closed in the backlog after the last Google edit', () => {
    const plan = planTasksSync([task()], [action({ done: true, updatedAt: '2026-10-08T12:00:00.000Z' })]);
    expect(plan.googleUpdates).toEqual([{ listId: 'L1', taskId: 'T1', done: true }]);
    expect(plan.backlogUpdates).toEqual([]);
  });

  it('reopens the task when a closed action is reopened in the backlog', () => {
    const plan = planTasksSync(
      [task({ completed: true, updated: '2026-10-08T10:00:00.000Z' })],
      [action({ done: false, updatedAt: '2026-10-08T12:00:00.000Z' })]
    );
    expect(plan.googleUpdates).toEqual([{ listId: 'L1', taskId: 'T1', done: false }]);
  });

  it('accepts the Date objects Sheets returns for updatedAt', () => {
    const plan = planTasksSync([task()], [action({ done: true, updatedAt: new Date('2026-10-08T12:00:00.000Z') })]);
    expect(plan.googleUpdates).toHaveLength(1);
  });

  it('does nothing when both sides agree', () => {
    const plan = planTasksSync([task({ completed: true })], [action({ done: true, tasksAccount: 'seb@example.com' })]);
    expect(plan).toEqual({ toCreate: [], backlogUpdates: [], googleUpdates: [], urlUpdates: [], linkUpdates: [], duplicates: [], accountUpdates: [] });
  });

  it('ignores actions that are not linked to Google Tasks', () => {
    const plan = planTasksSync([], [action({ sourceId: '' , done: true })]);
    expect(plan).toEqual({ toCreate: [], backlogUpdates: [], googleUpdates: [], urlUpdates: [], linkUpdates: [], duplicates: [], accountUpdates: [] });
  });
});

describe('gtaskDueDate', () => {
  it('keeps only the date the API stores', () => {
    expect(gtaskDueDate('2026-08-15T00:00:00.000Z')).toBe('2026-08-15');
    expect(gtaskDueDate('')).toBe('');
  });
});

describe('source link', () => {
  it('prefers the email the task was created from, then the assigning doc or space, then the task itself', () => {
    const view = 'https://tasks.google.com/task/abc';
    expect(gtaskSourceUrl({ links: [{ type: 'email', link: 'https://mail.google.com/mail/#all/123' }], webViewLink: view }))
      .toBe('https://mail.google.com/mail/#all/123');
    expect(gtaskSourceUrl({ assignmentInfo: { linkToTask: 'https://docs.google.com/document/d/x' }, webViewLink: view }))
      .toBe('https://docs.google.com/document/d/x');
    expect(gtaskSourceUrl({ webViewLink: view })).toBe(view);
    expect(gtaskSourceUrl({})).toBe('');
  });

  it('fills in the link of an action that was already linked, once', () => {
    const url = 'https://mail.google.com/mail/#all/123';
    expect(planTasksSync([task({ sourceUrl: url })], [action()]).urlUpdates).toEqual([{ actionId: 'ACT-000001', sourceUrl: url }]);
    expect(planTasksSync([task({ sourceUrl: url })], [action({ sourceUrl: url })]).urlUpdates).toEqual([]);
  });
});

describe('planTasksSync with a hand-kept "Task ID" column', () => {
  const legacy = (overrides: Partial<LinkedActionLite> = {}) => action({ id: 'ACT-000010', sourceId: '', legacyTaskId: 'T1', ...overrides });

  it('links the existing action instead of importing the task again', () => {
    const plan = planTasksSync([task()], [legacy()]);
    expect(plan.toCreate).toEqual([]);
    expect(plan.linkUpdates).toEqual([{ actionId: 'ACT-000010', sourceId: gtaskSourceId('L1', 'T1') }]);
    expect(plan.duplicates).toEqual([]);
  });

  it('removes the duplicate an earlier sync created and keeps the original action', () => {
    const plan = planTasksSync([task()], [legacy(), action({ id: 'ACT-000099' })]);
    expect(plan.toCreate).toEqual([]);
    expect(plan.duplicates).toEqual(['ACT-000099']);
    expect(plan.linkUpdates).toEqual([{ actionId: 'ACT-000010', sourceId: gtaskSourceId('L1', 'T1') }]);
  });

  it('accepts a Task ID prefixed with its list', () => {
    expect(planTasksSync([task()], [legacy({ legacyTaskId: 'L1:T1' })]).linkUpdates).toHaveLength(1);
  });

  it('syncs the done state on the original action once linked', () => {
    const plan = planTasksSync([task({ completed: true, updated: '2026-10-08T11:00:00.000Z' })], [legacy()]);
    expect(plan.backlogUpdates).toEqual([{ actionId: 'ACT-000010', done: true }]);
  });

  it('changes nothing once the original action is linked', () => {
    const plan = planTasksSync([task()], [legacy({ sourceId: gtaskSourceId('L1', 'T1') })]);
    expect(plan.linkUpdates).toEqual([]);
    expect(plan.duplicates).toEqual([]);
  });
});

describe('tasks account', () => {
  it('owns a linked task when no account is recorded or it is the current one', () => {
    expect(ownsLinkedTask('', 'seb@example.com')).toBe(true);
    expect(ownsLinkedTask(undefined, 'seb@example.com')).toBe(true);
    expect(ownsLinkedTask('Seb@Example.com', 'seb@example.com')).toBe(true);
    expect(ownsLinkedTask('paul@example.com', 'seb@example.com')).toBe(false);
  });

  it('records the account of linked actions that lack it', () => {
    const task = { listId: 'L1', listTitle: 'Inbox', id: 'T1', title: 'Do it', notes: '', due: '', completed: false, updated: '2026-10-01T00:00:00Z', sourceUrl: '' };
    const base = { sourceId: gtaskSourceId('L1', 'T1'), done: false, updatedAt: '2026-10-01T00:00:00Z', sourceUrl: '' };
    expect(planTasksSync([task], [{ id: 'A1', ...base }]).accountUpdates).toEqual(['A1']);
    expect(planTasksSync([task], [{ id: 'A1', ...base, tasksAccount: 'seb@example.com' }]).accountUpdates).toEqual([]);
  });
});
