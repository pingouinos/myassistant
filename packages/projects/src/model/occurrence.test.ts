import { describe, expect, it } from 'vitest';
import { occurrenceOf, planOccurrences } from './occurrence';
import { TaskEntity } from './task';

function task(fields: Partial<TaskEntity> & { id: string }): TaskEntity {
  return {
    parentId: 'P', title: 'Weekly report', description: 'd', state: 'Done', priority: 'P1', owner: 'Paul', ownerPeople: [{ name: 'Paul', email: 'paul@corp.com' }],
    tags: ['G-1'], inPlanning: true, start: '2026-10-01', end: '2026-10-12', due: '2026-10-12', progress: 100, order: 2, dependencies: ['X'],
    milestone: false, type: 'Email', frequency: 'Weekly', source: 'Google Tasks', sourceId: 'GTASK:L:1', sourceUrl: 'u', tasksAccount: 'paul@corp.com',
    links: 'Doc | https://x', legacyNotes: '', createdBy: '', updatedBy: '', createdAt: '', updatedAt: '', status: 'active', ...fields
  } as TaskEntity;
}

describe('planOccurrences', () => {
  it('plans the next due date for a recurring task', () => {
    expect(planOccurrences(['A'], [task({ id: 'A' })], '2026-10-12')).toEqual([{ fromId: 'A', dueDate: '2026-10-19' }]);
  });
  it('ignores one-off tasks and does not duplicate an open occurrence of the same parent', () => {
    const all = [task({ id: 'A' }), task({ id: 'B', frequency: 'One-off' }), task({ id: 'C', state: 'Not started', due: '2026-10-19' })];
    expect(planOccurrences(['A', 'B'], all, '2026-10-12')).toEqual([]);
    const elsewhere = [task({ id: 'A' }), task({ id: 'C', parentId: 'Q', state: 'Not started', due: '2026-10-19' })];
    expect(planOccurrences(['A'], elsewhere, '2026-10-12')).toHaveLength(1);
  });
});

describe('occurrenceOf', () => {
  it('keeps parent, tags, owners and frequency, off planning and unlinked', () => {
    const next = occurrenceOf(task({ id: 'A' }), '2026-10-19', 'paul@corp.com');
    expect(next).toMatchObject({
      parentId: 'P', title: 'Weekly report', tags: ['G-1'], ownerPeople: [{ name: 'Paul', email: 'paul@corp.com' }], frequency: 'Weekly',
      due: '2026-10-19', state: 'Not started', inPlanning: false, start: '', end: '', dependencies: [], sourceId: '', tasksAccount: ''
    });
  });
});
