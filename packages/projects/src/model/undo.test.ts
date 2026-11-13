import { describe, expect, it } from 'vitest';
import { TaskEntity } from './task';
import { undoConflicts, undoItems, undoPatch } from './undo';

const row = (id: string, at: string, more: Partial<TaskEntity> = {}): TaskEntity =>
  ({ id, title: id, state: 'Not started', updatedAt: at, updatedBy: 'a@x', status: 'active', ...more } as TaskEntity);

describe('undoItems', () => {
  it('keeps only the changed columns of the changed tasks', () => {
    const before = [row('A', 't0', { start: '2099-01-01', end: '2099-01-02' }), row('B', 't0')];
    const after = [row('A', 't1', { start: '2099-01-03', end: '2099-01-02', updatedBy: 'b@x' }), row('B', 't0')];
    expect(undoItems(before, after)).toEqual([{ id: 'A', from: 't0', at: 't1', before: { start: '2099-01-01' } }]);
  });

  it('removes a task the write created, and brings back one it removed', () => {
    const before = [row('S', 't0'), row('O1', 't0')];
    const after = [row('S', 't0'), row('O1', 't1', { status: 'deleted' }), row('O2', 't1')];
    expect(undoItems(before, after)).toEqual([
      { id: 'O1', from: 't0', at: 't1', before: { status: 'active' } },
      { id: 'O2', from: '', at: 't1', before: { status: 'deleted' } }
    ]);
  });
});

describe('undoConflicts', () => {
  it('flags a task changed or gone since', () => {
    const items = [{ id: 'A', from: '', at: 't1', before: {} }, { id: 'B', from: '', at: 't1', before: {} }, { id: 'C', from: '', at: 't1', before: {} }];
    expect(undoConflicts([row('A', 't1'), row('B', 't2', { updatedBy: 'v@x' })], items)).toEqual([
      { id: 'B', title: 'B', by: 'v@x' },
      { id: 'C', title: '', by: '' }
    ]);
  });
});

describe('undoPatch', () => {
  it('writes only columns the undo may touch', () => {
    const patch = undoPatch({ id: 'A', from: '', at: '', before: { title: 'X', updatedBy: 'z', sourceId: 'g', bogus: 1, status: 'weird' } }, ['title', 'updatedBy', 'sourceId', 'status']);
    expect(patch).toEqual({ title: 'X', status: 'active' });
  });
});
