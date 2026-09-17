import { describe, expect, it } from 'vitest';
import { effectiveParent } from './tasks';
import type { Task } from '../scheduling';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'T1', name: 'Task', start: '2026-01-01', end: '2026-01-02', progress: 0,
    dependencies: [], resource: '', color: '', parent: '', locked: false, conflict: false,
    tags: [], extra: {},
    ...overrides
  };
}

describe('effectiveParent', () => {
  it('returns the parent id when the parent task has dates', () => {
    const phase = makeTask({ id: 'PHASE', start: '2026-01-01', end: '2026-01-10' });
    const child = makeTask({ id: 'CHILD', parent: 'PHASE' });
    expect(effectiveParent(child, [phase, child])).toBe('PHASE');
  });

  it('falls back to root ("") when the parent has no dates of its own', () => {
    // A summary/phase row created directly in the sheet without Start/End
    // (its span meant to be derived from children) is never rendered as a
    // Gantt bar client-side (renderProject_ skips it) — so its children show
    // up flattened at the root level, exactly like a real root-level task.
    const phase = makeTask({ id: 'PHASE', start: '', end: '' });
    const child = makeTask({ id: 'CHILD', parent: 'PHASE' });
    const rootTask = makeTask({ id: 'ROOT', parent: '' });
    expect(effectiveParent(child, [phase, child, rootTask])).toBe('');
    expect(effectiveParent(child, [phase, child, rootTask])).toBe(effectiveParent(rootTask, [phase, child, rootTask]));
  });

  it('falls back to root when the declared parent id does not resolve to any task', () => {
    const orphan = makeTask({ id: 'CHILD', parent: 'GHOST' });
    expect(effectiveParent(orphan, [orphan])).toBe('');
  });

  it('ignores a self-referencing parent', () => {
    const selfParented = makeTask({ id: 'LOOP', parent: 'LOOP' });
    expect(effectiveParent(selfParented, [selfParented])).toBe('');
  });

  it('returns "" for a plain root-level task', () => {
    const root = makeTask({ id: 'ROOT', parent: '' });
    expect(effectiveParent(root, [root])).toBe('');
  });
});
