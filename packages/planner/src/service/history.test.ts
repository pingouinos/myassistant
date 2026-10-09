import { describe, expect, it } from 'vitest';
import { snapshotTasks, diffSnapshots, serializeTasks } from './history';
import type { Task } from '../scheduling';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'T1', name: 'Task', start: '2026-01-01', end: '2026-01-02', progress: 0,
    dependencies: [], resource: '', color: '', parent: '', locked: false, conflict: false,
    tags: [], extra: {},
    ...overrides
  };
}

describe('diffSnapshots', () => {
  it('returns only the changed fields for an update', () => {
    const a = makeTask({ id: 'A' });
    const before = snapshotTasks([a]);
    a.progress = 50;
    const entries = diffSnapshots(before, [a], 'update', 'A');
    expect(entries).toEqual([{ operation: 'update', entityId: 'A', before: { progress: 0 }, after: { progress: 50 } }]);
  });

  it('is not fooled by in-place mutation of nested arrays (snapshot is a deep copy)', () => {
    const a = makeTask({ id: 'A', dependencies: ['X'] });
    const before = snapshotTasks([a]);
    a.dependencies.push('Y');
    const [entry] = diffSnapshots(before, [a], 'add_dependency', 'A');
    expect(entry.before).toEqual({ dependencies: ['X'] });
    expect(entry.after).toEqual({ dependencies: ['X', 'Y'] });
  });

  it('logs the primary task with the operation and the others as cascade', () => {
    const a = makeTask({ id: 'A' });
    const b = makeTask({ id: 'B' });
    const before = snapshotTasks([a, b]);
    a.end = '2026-01-05';
    b.start = '2026-01-06';
    const entries = diffSnapshots(before, [a, b], 'reschedule', 'A');
    expect(entries.map(e => [e.entityId, e.operation])).toEqual([['A', 'reschedule'], ['B', 'cascade']]);
  });

  it('logs creations and deletions with a null side', () => {
    const a = makeTask({ id: 'A' });
    const b = makeTask({ id: 'B' });
    const created = diffSnapshots(snapshotTasks([a]), [a, b], 'create', 'B');
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ operation: 'create', entityId: 'B', before: null });

    const deleted = diffSnapshots(snapshotTasks([a, b]), [a], 'delete', 'B');
    expect(deleted).toHaveLength(1);
    expect(deleted[0]).toMatchObject({ operation: 'delete', entityId: 'B', after: null });
  });

  it('returns nothing when nothing changed', () => {
    const a = makeTask({ id: 'A' });
    expect(diffSnapshots(snapshotTasks([a]), [a], 'update', 'A')).toEqual([]);
  });
});

describe('serializeTasks', () => {
  it('ignores row order, row numbers and the computed conflict flag', () => {
    const a = makeTask({ id: 'A', row: 2 });
    const b = makeTask({ id: 'B', row: 3 });
    const swapped = [{ ...b, row: 2, conflict: true }, { ...a, row: 3 }];
    expect(serializeTasks(swapped)).toBe(serializeTasks([a, b]));
  });

  it('changes when a persisted field changes', () => {
    const a = makeTask({ id: 'A' });
    expect(serializeTasks([{ ...a, name: 'Renamed' }])).not.toBe(serializeTasks([a]));
  });
});
