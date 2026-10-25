import { describe, expect, it } from 'vitest';
import { occurrenceLite, occurrenceOf } from './occurrence';
import { TaskEntity } from './task';

function task(fields: Partial<TaskEntity> & { id: string }): TaskEntity {
  return {
    parentId: 'P', title: 'Weekly report', description: 'd', state: 'Not started', priority: 'P1', owner: 'Paul', ownerPeople: [{ name: 'Paul', email: 'paul@corp.com' }],
    tags: ['G-1'], inPlanning: true, start: '2026-10-01', end: '2026-10-12', due: '2026-10-12', progress: null, order: 2, dependencies: ['X'],
    milestone: false, type: 'Email', frequency: 'Weekly', recurrence: null, source: 'Google Tasks', sourceId: 'GTASK:L:1', sourceUrl: 'u', tasksAccount: 'paul@corp.com',
    links: 'Doc | https://x', createdBy: '', updatedBy: '', createdAt: '', updatedAt: '', status: 'active', ...fields
  } as TaskEntity;
}

describe('occurrenceOf', () => {
  it('takes title, owners, tags and planning from the series, dated, unlinked', () => {
    const occ = occurrenceOf(task({ id: 'S' }), { n: 3, title: 'Weekly report 3', start: '2026-10-19', end: '2026-10-20' }, 2, 'paul@corp.com');
    expect(occ).toMatchObject({
      parentId: 'S', title: 'Weekly report 3', state: 'Not started', tags: ['G-1'], ownerPeople: [{ name: 'Paul', email: 'paul@corp.com' }],
      inPlanning: true, start: '2026-10-19', end: '2026-10-20', due: '2026-10-20', frequency: '', recurrence: { series: 'S', n: 3 },
      dependencies: [], sourceId: '', tasksAccount: '', order: 2
    });
  });
});

describe('occurrenceLite', () => {
  it('counts a task as touched once started or with progress', () => {
    expect(occurrenceLite(task({ id: 'A' })).untouched).toBe(true);
    expect(occurrenceLite(task({ id: 'A', state: 'In progress' })).untouched).toBe(false);
    expect(occurrenceLite(task({ id: 'A', progress: 20 })).untouched).toBe(false);
    expect(occurrenceLite(task({ id: 'A', recurrence: { series: 'S', n: 1 } })).mark).toEqual({ series: 'S', n: 1 });
  });
});
