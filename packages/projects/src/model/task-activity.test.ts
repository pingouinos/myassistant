import { describe, expect, it } from 'vitest';
import { inputToPatch, isLocked, normalizeState, toPayload, trackedChanges, TaskEntity } from './task';
import { changesSince, lastComments, sortActivity, ActivityItem } from './activity';

describe('inputToPatch', () => {
  it('only returns fields that were sent', () => {
    expect(inputToPatch({ state: 'in progress' })).toEqual({ state: 'In progress' });
  });

  it('normalizes dates, priority, progress and owners', () => {
    const patch = inputToPatch({
      due: '27/10/2026', start: '2026-10-01', end: '', priority: 'high', progress: 140,
      owners: [{ name: 'Paul', email: 'paul@corp.com' }, { name: 'Paul', email: 'paul@corp.com' }]
    });
    expect(patch).toMatchObject({ due: '2026-10-27', start: '2026-10-01', end: '', priority: 'P1', progress: 100, owner: 'Paul' });
    expect(patch.ownerPeople).toHaveLength(1);
  });

  it('refuses an empty title and an end before the start', () => {
    expect(() => inputToPatch({ title: '  ' })).toThrow(/titre/);
    expect(() => inputToPatch({ start: '2026-10-10', end: '2026-10-01' })).toThrow(/fin/);
  });
});

describe('payload and tracking', () => {
  it('falls back to safe defaults for a row typed by hand', () => {
    const p = toPayload({ id: 'T1', title: 'x', state: '', owner: 'Ann, Bob' } as unknown as TaskEntity);
    expect(p).toMatchObject({ state: 'Not started', priority: 'P2', inPlanning: false, progress: 0, googleTaskLinked: false });
    expect(p.owners.map(o => o.name)).toEqual(['Ann', 'Bob']);
    expect(normalizeState('DONE')).toBe('Done');
  });

  it('tracks only meaningful changes to followed fields', () => {
    const before = { state: 'Not started', due: '2026-10-01', description: 'a', inPlanning: false };
    expect(trackedChanges(before, { state: 'Done', due: '2026-10-01', description: 'b', inPlanning: true })).toEqual([
      { field: 'state', before: 'Not started', after: 'Done' },
      { field: 'inPlanning', before: 'non', after: 'oui' }
    ]);
  });
});

describe('sortActivity', () => {
  it('shows the most recent first', () => {
    const item = (id: string, at: string) => ({ id, at } as ActivityItem);
    expect(sortActivity([item('a', '2026-08-14'), item('b', '2026-10-01T10:00:00Z'), item('c', '2026-10-01T10:00:00Z')]).map(i => i.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('Gantt lock', () => {
  it('locks only on an explicit choice, milestones included (they follow their links, like MS Project)', () => {
    expect(isLocked({ locked: '', milestone: true })).toBe(false);
    expect(isLocked({ locked: '', milestone: false })).toBe(false);
    expect(isLocked({ locked: 'no', milestone: true })).toBe(false);
    expect(isLocked({ locked: 'yes', milestone: false })).toBe(true);
    expect(inputToPatch({ locked: true })).toEqual({ locked: 'yes' });
    expect(inputToPatch({ locked: false })).toEqual({ locked: 'no' });
  });

  it('logs only a change of the effective lock', () => {
    expect(trackedChanges({ locked: '', milestone: false }, { locked: 'no' })).toEqual([]);
    expect(trackedChanges({ locked: '', milestone: true }, { locked: 'no' })).toEqual([]);
    expect(trackedChanges({ locked: '', milestone: true }, { locked: 'yes' })).toEqual([{ field: 'locked', before: 'non', after: 'oui' }]);
  });
});

describe('changesSince', () => {
  const item = (field: string, at: string, kind: 'change' | 'comment' = 'change'): ActivityItem =>
    ({ id: field + at, taskId: 'T', at, by: '', kind, field, before: '', after: '', text: '', edited: false });
  it('keeps replayed fields changed from `since`, oldest first', () => {
    const items = [
      item('end', '2026-11-02T10:00:00Z'), item('state', '2026-10-20T00:00:00Z'), item('title', '2026-11-01T00:00:00Z'),
      item('', '2026-11-01T00:00:00Z', 'comment'), item('state', '2026-10-30T00:00:00Z')
    ];
    expect(changesSince(items, '2026-10-27T00:00:00Z').map(i => i.field + '@' + i.at.slice(0, 10))).toEqual(['state@2026-10-30', 'end@2026-11-02']);
    expect(changesSince(items, '')).toEqual([]);
  });
});

describe('lastComments', () => {
  it('keeps the latest non-empty comment of each task', () => {
    const c = (taskId: string, at: string, text: string, kind: 'comment' | 'change' = 'comment'): ActivityItem =>
      ({ id: taskId + at, taskId, at, by: 'a@x', kind, field: '', before: '', after: '', text, edited: false });
    const out = lastComments([c('T1', '2026-11-02T00:00:00Z', 'récent'), c('T1', '2026-10-01T00:00:00Z', 'ancien'), c('T2', '2026-11-03T00:00:00Z', ''), c('T3', '2026-11-03T00:00:00Z', 'x', 'change')]);
    expect(Object.keys(out)).toEqual(['T1']);
    expect(out.T1.text).toBe('récent');
  });
});
