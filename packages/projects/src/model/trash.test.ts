import { describe, expect, it } from 'vitest';
import { TrashRow, deletionBatch, trashEntries } from './trash';

const T1 = '2026-11-03T10:00:00.000Z';
const T2 = '2026-11-03T11:00:00.000Z';
const row = (id: string, parentId: string, status = 'active', updatedAt = T1, extra: Partial<TrashRow> = {}): TrashRow =>
  ({ id, parentId, title: id, status, updatedAt, updatedBy: 'ann@corp.com', ...extra });

describe('trash', () => {
  it('lists each deletion once, newest first, with its subtasks', () => {
    const rows = [row('L', '', 'deleted', T2), row('A', 'L', 'deleted', T2), row('B', 'L', 'deleted', T1), row('C', '')];
    expect(trashEntries(rows).map(e => [e.id, e.subtasks, e.parentTitle])).toEqual([['L', 1, ''], ['B', 0, '']]);
    expect(deletionBatch(rows, 'L').map(r => r.id)).toEqual(['L', 'A']);
    expect(deletionBatch(rows, 'C')).toEqual([]);
  });

  it('tells apart two people deleting in the same millisecond', () => {
    const rows = [row('L', '', 'deleted'), row('A', 'L', 'deleted', T1, { updatedBy: 'paul@corp.com' })];
    expect(trashEntries(rows).map(e => e.id).sort()).toEqual(['A', 'L']);
  });

  it('leaves out occurrences removed by their live series', () => {
    const rows = [row('S', ''), row('O', 'S', 'deleted', T1, { recurrence: { series: 'S', n: 2 } })];
    expect(trashEntries(rows)).toEqual([]);
  });
});
